/**
 * Seed OrderKing demo accounts, rooms, schedules, and one week of scans.
 *
 * Prerequisites:
 * 1. Apply backend/supabase/schema.sql in the Supabase SQL Editor
 * 2. Fill backend/.env (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY at minimum)
 *
 * Run from the backend folder: npm run seed
 *
 * Scans cannot be deleted because their audit rows are append-only.
 * The seed therefore uses stable identifiers and inserts only missing rows,
 * so running it again does not create duplicates.
 *
 * Fail closed: any missing env or database error aborts with a non-zero exit code.
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseService } from "../src/lib/supabase";
import { getZonedDay, getZonedNow, localDayRangeUtc } from "../src/modules/rooms/services/room-status";

config({ path: resolve(process.cwd(), ".env") });

const SEED_PASSWORD = "Password123!";
const HISTORY_DAYS = 7;
const UUID_NAMESPACE = "6f1c2a8e-4b7d-4e21-9a55-0d3c8f7b1e42";

type SeedUserSpec = {
  email: string;
  password: string;
  name: string;
  role: "admin" | "staff";
};

const SEED_USERS: SeedUserSpec[] = [
  {
    email: "admin@orderking.local",
    password: SEED_PASSWORD,
    name: "OrderKing Admin",
    role: "admin",
  },
  {
    email: "staff@orderking.local",
    password: SEED_PASSWORD,
    name: "Amira Hassan",
    role: "staff",
  },
];

type SeedRoomSpec = {
  name: string;
  floor: number;
  qrToken: string;
  startTime: string;
  endTime: string;
};

/** Windows are spread through the day so today can show done, due, and overdue rooms. */
const SEED_ROOMS: SeedRoomSpec[] = [
  { name: "Reception", floor: 1, qrToken: "seed-floor-1-reception", startTime: "00:00", endTime: "01:00" },
  { name: "Lobby", floor: 1, qrToken: "seed-floor-1-lobby", startTime: "01:00", endTime: "02:00" },
  { name: "Kitchen", floor: 1, qrToken: "seed-floor-1-kitchen", startTime: "06:00", endTime: "07:00" },
  { name: "Meeting Room", floor: 1, qrToken: "seed-floor-1-meeting-room", startTime: "08:00", endTime: "09:00" },
  { name: "Office", floor: 1, qrToken: "seed-floor-1-office", startTime: "09:00", endTime: "10:00" },
  { name: "Reception", floor: 2, qrToken: "seed-floor-2-reception", startTime: "11:00", endTime: "12:00" },
  { name: "Conference Room", floor: 2, qrToken: "seed-floor-2-conference-room", startTime: "13:00", endTime: "14:00" },
  { name: "Break Room", floor: 2, qrToken: "seed-floor-2-break-room", startTime: "15:00", endTime: "16:00" },
  { name: "Storage", floor: 2, qrToken: "seed-floor-2-storage", startTime: "17:00", endTime: "18:00" },
  { name: "Corridor", floor: 2, qrToken: "seed-floor-2-corridor", startTime: "20:00", endTime: "21:00" },
];

/** Yesterday this room's window has no scan, so the overdue report lists it. */
const MISSED_ROOM_TOKEN = "seed-floor-1-kitchen";
/** Today this room's ended window has no scan, so today's rooms include an overdue room when that window has ended. */
const TODAY_OVERDUE_ROOM_TOKEN = "seed-floor-1-lobby";

type Counts = { created: number; skipped: number };

function counts(): Counts {
  return { created: 0, skipped: 0 };
}

function fail(step: string, error: { message?: string } | null | undefined): never {
  throw new Error(`${step}: ${error?.message ?? "unknown database error"}`);
}

function timeZone(): string {
  return process.env.APP_TIMEZONE || "Africa/Cairo";
}

function timeToMinutes(value: string): number {
  const [hours = "0", minutes = "0"] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

function addDays(date: string, days: number): string {
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

/** UUID version 5: the same name always produces the same UUID. */
function uuidV5(name: string): string {
  const namespace = Buffer.from(UUID_NAMESPACE.replaceAll("-", ""), "hex");
  const hash = createHash("sha1").update(namespace).update(name).digest();
  hash[6] = ((hash[6] ?? 0) & 0x0f) | 0x50;
  hash[8] = ((hash[8] ?? 0) & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** UTC timestamp for a local clock time on a local calendar date. */
function localTimeToUtc(date: string, minutes: number, zone: string): string {
  const day = getZonedDay(date, zone);
  const start = Date.parse(localDayRangeUtc(day).from);
  return new Date(start + minutes * 60_000).toISOString();
}

async function findAuthUserByEmail(supabase: SupabaseClient, email: string): Promise<User | null> {
  const normalized = email.toLowerCase();
  let page = 1;
  const perPage = 200;

  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) fail(`Could not list auth users while looking for ${email}`, error);

    const match = data.users.find((user) => user.email?.toLowerCase() === normalized);
    if (match) return match;
    if (data.users.length < perPage) return null;
    page += 1;
  }
}

async function ensureAuthUser(supabase: SupabaseClient, spec: SeedUserSpec, tally: Counts): Promise<User> {
  const { data, error } = await supabase.auth.admin.createUser({
    email: spec.email,
    password: spec.password,
    email_confirm: true,
    user_metadata: { name: spec.name },
  });

  if (!error && data.user) {
    tally.created += 1;
    return data.user;
  }

  const message = error?.message.toLowerCase() ?? "";
  const alreadyExists =
    error?.code === "email_exists" || message.includes("already") || message.includes("registered");
  if (!alreadyExists) fail(`Could not create auth user ${spec.email}`, error);

  const existing = await findAuthUserByEmail(supabase, spec.email);
  if (!existing) {
    throw new Error(`Auth user ${spec.email} reported as existing but was not found`);
  }
  tally.skipped += 1;
  return existing;
}

async function seedAccounts(supabase: SupabaseClient): Promise<{ staffId: string; tally: Counts }> {
  const tally = counts();
  let staffId = "";

  for (const spec of SEED_USERS) {
    const user = await ensureAuthUser(supabase, spec, tally);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, name: spec.name, role: spec.role }, { onConflict: "id" });
    if (error) fail(`Could not save profile for ${spec.email}`, error);
    if (spec.role === "staff") staffId = user.id;
  }

  return { staffId, tally };
}

type SeededRoom = SeedRoomSpec & { id: string; scheduleId: string };

async function seedRoomsAndSchedules(
  supabase: SupabaseClient,
  staffId: string,
): Promise<{ rooms: SeededRoom[]; roomTally: Counts; scheduleTally: Counts }> {
  const roomTally = counts();
  const scheduleTally = counts();
  const rooms: SeededRoom[] = [];

  for (const spec of SEED_ROOMS) {
    const { data: existingRoom, error: roomReadError } = await supabase
      .from("rooms")
      .select("id")
      .eq("qr_token", spec.qrToken)
      .maybeSingle();
    if (roomReadError) fail(`Could not look up room ${spec.qrToken}`, roomReadError);

    let roomId = existingRoom?.id as string | undefined;
    if (roomId) {
      roomTally.skipped += 1;
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("rooms")
        .insert({
          name: spec.name,
          floor: spec.floor,
          qr_token: spec.qrToken,
          is_active: true,
        })
        .select("id")
        .single();
      if (insertError || !inserted) fail(`Could not create room ${spec.name} on floor ${spec.floor}`, insertError);
      roomId = inserted.id as string;
      roomTally.created += 1;
    }

    const { data: existingSchedules, error: scheduleReadError } = await supabase
      .from("cleaning_schedules")
      .select("id, start_time, end_time")
      .eq("room_id", roomId);
    if (scheduleReadError) fail(`Could not look up schedules for ${spec.qrToken}`, scheduleReadError);

    const existingSchedule = ((existingSchedules ?? []) as { id: string; start_time: string; end_time: string }[]).find(
      (schedule) =>
        schedule.start_time.slice(0, 5) === spec.startTime && schedule.end_time.slice(0, 5) === spec.endTime,
    );

    let scheduleId = existingSchedule?.id;
    if (scheduleId) {
      scheduleTally.skipped += 1;
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("cleaning_schedules")
        .insert({
          room_id: roomId,
          staff_id: staffId,
          start_time: spec.startTime,
          end_time: spec.endTime,
          days_of_week: null,
          is_active: true,
        })
        .select("id")
        .single();
      if (insertError || !inserted) fail(`Could not create schedule for ${spec.qrToken}`, insertError);
      scheduleId = inserted.id as string;
      scheduleTally.created += 1;
    }

    rooms.push({ ...spec, id: roomId, scheduleId });
  }

  return { rooms, roomTally, scheduleTally };
}

async function seedScans(
  supabase: SupabaseClient,
  rooms: SeededRoom[],
  staffId: string,
): Promise<{ tally: Counts; missed: string }> {
  const tally = counts();
  const zone = timeZone();
  const now = getZonedNow(new Date(), zone);
  const yesterday = addDays(now.date, -1);
  const days: string[] = [];
  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    days.push(addDays(now.date, -offset));
  }

  for (const date of days) {
    for (const [index, room] of rooms.entries()) {
      const isToday = date === now.date;
      if (isToday && now.minutes <= timeToMinutes(room.endTime)) continue;
      if (date === yesterday && room.qrToken === MISSED_ROOM_TOKEN) continue;
      if (isToday && room.qrToken === TODAY_OVERDUE_ROOM_TOKEN) continue;

      const id = uuidV5(`scan|${room.qrToken}|${date}`);
      const { data: existing, error: readError } = await supabase
        .from("scans")
        .select("id")
        .eq("id", id)
        .maybeSingle();
      if (readError) fail(`Could not look up scan for ${room.qrToken} on ${date}`, readError);
      if (existing) {
        tally.skipped += 1;
        continue;
      }

      const start = timeToMinutes(room.startTime);
      const end = timeToMinutes(room.endTime);
      const scannedAt = localTimeToUtc(date, start + Math.floor((end - start) / 2), zone);
      const withDetails = (index + Number(date.slice(-2))) % 3 === 0;

      const { error: insertError } = await supabase.from("scans").insert({
        id,
        room_id: room.id,
        staff_id: staffId,
        schedule_id: room.scheduleId,
        scanned_at: scannedAt,
        checklist: withDetails
          ? [
              { item: "Wipe surfaces", done: true },
              { item: "Empty bins", done: true },
              { item: "Mop floor", done: index % 2 === 0 },
            ]
          : null,
        note: withDetails ? "Cleaning completed as scheduled." : null,
      });
      if (insertError) {
        if (insertError.code === "23505") {
          tally.skipped += 1;
          continue;
        }
        fail(`Could not create scan for ${room.qrToken} on ${date}`, insertError);
      }
      tally.created += 1;
    }
  }

  return { tally, missed: `${yesterday} ${MISSED_ROOM_TOKEN}` };
}

function printCounts(label: string, tally: Counts): void {
  console.log(`  ${label}: ${tally.created} created, ${tally.skipped} already present`);
}

async function main(): Promise<void> {
  assertSeedEnv();
  const supabase = getSupabaseService();

  console.log("Seeding demo accounts…");
  const accounts = await seedAccounts(supabase);
  printCounts("Accounts", accounts.tally);

  console.log("Seeding rooms and schedules…");
  const places = await seedRoomsAndSchedules(supabase, accounts.staffId);
  printCounts("Rooms", places.roomTally);
  printCounts("Schedules", places.scheduleTally);

  console.log("Seeding scans for the last week…");
  const scans = await seedScans(supabase, places.rooms, accounts.staffId);
  printCounts("Scans", scans.tally);
  console.log(`  Missed cleaning left without a scan: ${scans.missed}`);

  console.log("\nSeed complete.");
  console.log(`Test logins (password for all): ${SEED_PASSWORD}`);
  console.log("  Admin: admin@orderking.local");
  console.log("  Staff: staff@orderking.local");
}

function assertSeedEnv(): void {
  const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const;
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing env: ${missing.join(", ")}. Copy .env.example → .env and fill Supabase keys.`,
    );
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error("\nSeed failed:", message);
  process.exit(1);
});
