-- OrderKing Cleaning Plan Manager — database schema
-- Run once in the Supabase SQL Editor (Dashboard → SQL → New query).
-- Service role (backend / seed) bypasses RLS; clients should not write tables directly.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('staff', 'admin');
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role public.user_role not null default 'staff',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_name_not_blank check (length(trim(name)) > 0)
);

comment on table public.profiles is 'App profile linked 1:1 with auth.users; holds the role staff or admin.';

-- New signups always become staff. A role sent in signup metadata is ignored,
-- so a user cannot register themselves as an admin. Admin accounts are set by the seed or service role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    'staff'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Rooms
-- ---------------------------------------------------------------------------
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  floor integer not null,
  qr_token text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rooms_name_not_blank check (length(trim(name)) > 0),
  constraint rooms_qr_token_not_blank check (length(trim(qr_token)) > 0)
);

comment on column public.rooms.qr_token is 'Unique token encoded in the room QR code. Scanning it identifies the room.';

create index if not exists rooms_floor_idx on public.rooms (floor);

-- ---------------------------------------------------------------------------
-- Cleaning schedules
-- ---------------------------------------------------------------------------
create table if not exists public.cleaning_schedules (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  staff_id uuid references public.profiles (id) on delete set null,
  start_time time not null,
  end_time time not null,
  -- 0 = Sunday ... 6 = Saturday. Null means the schedule applies every day.
  days_of_week smallint[],
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cleaning_schedules_end_after_start check (end_time > start_time),
  constraint cleaning_schedules_days_valid check (
    days_of_week is null
    or (
      cardinality(days_of_week) > 0
      and days_of_week <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
    )
  )
);

create index if not exists cleaning_schedules_room_id_idx on public.cleaning_schedules (room_id);
create index if not exists cleaning_schedules_staff_id_idx on public.cleaning_schedules (staff_id);

-- ---------------------------------------------------------------------------
-- Scans (proof that a room was cleaned)
-- ---------------------------------------------------------------------------
create table if not exists public.scans (
  -- Client-generated UUID (scan_id). No default: the phone creates the id,
  -- including while offline, so a retry of the same id hits this primary key.
  id uuid primary key,
  room_id uuid not null references public.rooms (id) on delete restrict,
  staff_id uuid not null references public.profiles (id) on delete restrict,
  schedule_id uuid references public.cleaning_schedules (id) on delete set null,
  scanned_at timestamptz not null,
  received_at timestamptz not null default now(),
  checklist jsonb,
  photo_path text,
  note text,
  constraint scans_checklist_is_array check (
    checklist is null or jsonb_typeof(checklist) = 'array'
  )
);

comment on column public.scans.id is 'Client-generated scan_id. Inserting the same id again conflicts, so retries do not create duplicates.';
comment on column public.scans.scanned_at is 'Time recorded on the phone when the QR code was scanned, including offline scans.';
comment on column public.scans.photo_path is 'Object path inside the private scan-photos bucket.';

create index if not exists scans_room_id_idx on public.scans (room_id);
create index if not exists scans_staff_id_idx on public.scans (staff_id);
create index if not exists scans_scanned_at_idx on public.scans (scanned_at);

-- ---------------------------------------------------------------------------
-- Audit log (append-only hash chain)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_log (
  seq bigint generated always as identity primary key,
  scan_id uuid not null references public.scans (id) on delete restrict,
  action text not null,
  payload jsonb not null,
  previous_hash text not null,
  hash text not null,
  created_at timestamptz not null default now(),
  constraint audit_log_action_not_blank check (length(trim(action)) > 0),
  constraint audit_log_hash_format check (hash ~ '^[0-9a-f]{64}$'),
  constraint audit_log_previous_hash_format check (previous_hash ~ '^[0-9a-f]{64}$')
);

create index if not exists audit_log_scan_id_idx on public.audit_log (scan_id);

-- Recomputes every audit hash inside Postgres, using the same text as the insert trigger.
-- Postgres formats jsonb as text in its own way, so checking here avoids differences
-- that could appear if the API rebuilt that text in JavaScript.
create or replace function public.verify_audit_chain()
returns table (valid boolean, checked bigint, broken_at bigint)
language plpgsql
stable
security definer
-- Supabase installs pgcrypto, which provides digest(), in the extensions schema.
set search_path = public, extensions
as $$
declare
  row_data record;
  expected_previous text := repeat('0', 64);
  expected_hash text;
  row_count bigint := 0;
begin
  for row_data in
    select seq, scan_id, action, payload, previous_hash, hash, created_at
    from public.audit_log
    order by seq
  loop
    row_count := row_count + 1;

    expected_hash := encode(
      digest(
        public.audit_hash_input(
          row_data.previous_hash,
          row_data.seq,
          row_data.scan_id,
          row_data.action,
          row_data.payload,
          row_data.created_at
        ),
        'sha256'
      ),
      'hex'
    );

    if row_data.previous_hash <> expected_previous or row_data.hash <> expected_hash then
      return query select false, row_count, row_data.seq;
      return;
    end if;

    expected_previous := row_data.hash;
  end loop;

  return query select true, row_count, null::bigint;
end;
$$;

revoke all on function public.verify_audit_chain() from public;
revoke all on function public.verify_audit_chain() from anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.verify_audit_chain() to service_role;
  end if;
end $$;

-- Canonical text that is hashed. Verification recomputes the same text.
create or replace function public.audit_hash_input(
  p_previous_hash text,
  p_seq bigint,
  p_scan_id uuid,
  p_action text,
  p_payload jsonb,
  p_created_at timestamptz
)
returns text
language sql
immutable
as $$
  select p_previous_hash
    || '|' || p_seq::text
    || '|' || p_scan_id::text
    || '|' || p_action
    || '|' || p_payload::text
    || '|' || to_char(p_created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
$$;

create or replace function public.audit_log_set_hash()
returns trigger
language plpgsql
security definer
-- Supabase installs pgcrypto, which provides digest(), in the extensions schema.
set search_path = public, extensions
as $$
declare
  last_hash text;
begin
  -- Serialize audit inserts so two concurrent scans cannot link to the same previous hash.
  perform pg_advisory_xact_lock(hashtext('public.audit_log'));

  select hash into last_hash
  from public.audit_log
  order by seq desc
  limit 1;

  new.previous_hash := coalesce(last_hash, repeat('0', 64));
  new.hash := encode(
    digest(
      public.audit_hash_input(
        new.previous_hash,
        new.seq,
        new.scan_id,
        new.action,
        new.payload,
        new.created_at
      ),
      'sha256'
    ),
    'hex'
  );
  return new;
end;
$$;

drop trigger if exists audit_log_set_hash on public.audit_log;
create trigger audit_log_set_hash
  before insert on public.audit_log
  for each row execute function public.audit_log_set_hash();

create or replace function public.audit_log_prevent_change()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_log is append-only: % is not allowed', tg_op;
end;
$$;

drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update
  before update on public.audit_log
  for each row execute function public.audit_log_prevent_change();

drop trigger if exists audit_log_no_delete on public.audit_log;
create trigger audit_log_no_delete
  before delete on public.audit_log
  for each row execute function public.audit_log_prevent_change();

drop trigger if exists audit_log_no_truncate on public.audit_log;
create trigger audit_log_no_truncate
  before truncate on public.audit_log
  for each statement execute function public.audit_log_prevent_change();

-- Every new scan appends one audit row.
create or replace function public.audit_scan_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log (scan_id, action, payload)
  values (
    new.id,
    'scan.created',
    jsonb_build_object(
      'scan_id', new.id,
      'room_id', new.room_id,
      'staff_id', new.staff_id,
      'schedule_id', new.schedule_id,
      'scanned_at', new.scanned_at,
      'checklist', new.checklist,
      'photo_path', new.photo_path,
      'note', new.note
    )
  );
  return new;
end;
$$;

drop trigger if exists scans_audit_insert on public.scans;
create trigger scans_audit_insert
  after insert on public.scans
  for each row execute function public.audit_scan_insert();

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists rooms_set_updated_at on public.rooms;
create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

drop trigger if exists cleaning_schedules_set_updated_at on public.cleaning_schedules;
create trigger cleaning_schedules_set_updated_at
  before update on public.cleaning_schedules
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS helpers
-- security definer avoids recursive policy checks on profiles.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.is_assigned_room(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.cleaning_schedules
    where room_id = p_room_id
      and staff_id = auth.uid()
      and is_active
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_assigned_room(uuid) from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_assigned_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- Service role (used by Fastify + seed) bypasses RLS.
-- No insert/update/delete policies for authenticated/anon:
-- writes go through the Fastify API with the service role key.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.cleaning_schedules enable row level security;
alter table public.scans enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists rooms_select_assigned_or_admin on public.rooms;
create policy rooms_select_assigned_or_admin
  on public.rooms
  for select
  to authenticated
  using (public.is_admin() or public.is_assigned_room(id));

drop policy if exists cleaning_schedules_select_assigned_or_admin on public.cleaning_schedules;
create policy cleaning_schedules_select_assigned_or_admin
  on public.cleaning_schedules
  for select
  to authenticated
  using (public.is_admin() or staff_id = auth.uid());

drop policy if exists scans_select_own_or_admin on public.scans;
create policy scans_select_own_or_admin
  on public.scans
  for select
  to authenticated
  using (public.is_admin() or staff_id = auth.uid());

drop policy if exists audit_log_select_admin on public.audit_log;
create policy audit_log_select_admin
  on public.audit_log
  for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Realtime: admin dashboard live feed listens for new scans.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'scans'
     )
  then
    alter publication supabase_realtime add table public.scans;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Private storage bucket for scan photos.
-- No storage policies for anon/authenticated: the API creates short-lived signed URLs.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('scan-photos', 'scan-photos', false)
on conflict (id) do update
set public = false;
