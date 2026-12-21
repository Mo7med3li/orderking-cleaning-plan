import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import { ROLES, type Role } from "../../../common/enums/roles.enum";
import {
  getTimeZone,
  getZonedNow,
  scheduleAppliesToday,
  type ScheduleWindow,
} from "../../rooms/services/room-status";
import { scanBodySchema, type CreateScanBody } from "../schema/scans.validation";
import { withPhotoUrls, type ScanWithPhotoUrl } from "./scan-photos.service";

export type ScanUser = {
  id: string;
  role: Role;
};

export type ScanRow = {
  id: string;
  room_id: string;
  staff_id: string;
  schedule_id: string | null;
  scanned_at: string;
  received_at: string;
  checklist: unknown[] | null;
  photo_path: string | null;
  note: string | null;
};

export type ScanWithRoom = ScanRow & {
  room: { name: string; floor: number } | null;
};

export type CreateScanResult = {
  scan: ScanWithPhotoUrl<ScanRow>;
  created: boolean;
};

export type SyncItemResult =
  | { index: number; scan_id: string | null; status: "created" | "duplicate"; scan: ScanWithPhotoUrl<ScanRow> }
  | { index: number; scan_id: string | null; status: "failed"; statusCode: number; message: string };

const SCAN_COLUMNS =
  "id, room_id, staff_id, schedule_id, scanned_at, received_at, checklist, photo_path, note";

const INVALID_QR = "This QR code is not valid.";

function databaseError(message: string, error: { code?: string; message?: string } | null): AppError {
  console.error(message, { code: error?.code, message: error?.message });
  return new AppError(500, "Internal Server Error", message);
}

function timeToMinutes(value: string): number {
  const [hours = "0", minutes = "0"] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

async function findScan(id: string): Promise<ScanRow | null> {
  const { data, error } = await getSupabaseService()
    .from("scans")
    .select(SCAN_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw databaseError("Could not load scan", error);
  }
  return (data as ScanRow | null) ?? null;
}

/** Returns the saved scan for a repeated id, or 409 when another user owns that id. */
async function existingForUser(existing: ScanRow, user: ScanUser): Promise<CreateScanResult> {
  if (existing.staff_id !== user.id) {
    throw new AppError(409, "Conflict", "This scan id is already used by another scan");
  }
  const [scan] = await withPhotoUrls([existing]);
  return { scan: scan as ScanWithPhotoUrl<ScanRow>, created: false };
}

async function findRoomByToken(qrToken: string): Promise<{ id: string }> {
  const { data, error } = await getSupabaseService()
    .from("rooms")
    .select("id, is_active")
    .eq("qr_token", qrToken)
    .maybeSingle();

  if (error) {
    throw databaseError("Could not load room", error);
  }
  if (!data || !data.is_active) {
    throw new AppError(404, "Not Found", INVALID_QR);
  }
  return { id: data.id as string };
}

async function loadSchedulesForRoom(roomId: string, user: ScanUser): Promise<ScheduleWindow[]> {
  let query = getSupabaseService()
    .from("cleaning_schedules")
    .select("id, start_time, end_time, days_of_week, is_active")
    .eq("room_id", roomId)
    .eq("is_active", true);

  if (user.role !== ROLES.ADMIN) {
    query = query.eq("staff_id", user.id);
  }

  const { data, error } = await query;
  if (error) {
    throw databaseError("Could not load schedules", error);
  }
  return (data ?? []) as ScheduleWindow[];
}

/** Picks the schedule when exactly one schedule for this user covers the scan time. */
function matchingScheduleId(schedules: ScheduleWindow[], scannedAt: string): string | null {
  const timeZone = getTimeZone();
  const local = getZonedNow(new Date(scannedAt), timeZone);

  const matches = schedules.filter((schedule) => {
    if (!scheduleAppliesToday(schedule, local.weekday)) {
      return false;
    }
    const start = timeToMinutes(schedule.start_time);
    const end = timeToMinutes(schedule.end_time);
    return local.minutes >= start && local.minutes <= end;
  });

  return matches.length === 1 ? (matches[0]?.id ?? null) : null;
}

class ScansService {
  create = async (user: ScanUser, body: CreateScanBody): Promise<CreateScanResult> => {
    const scanId = body.scan_id.toLowerCase();

    const existing = await findScan(scanId);
    if (existing) {
      return await existingForUser(existing, user);
    }

    const room = await findRoomByToken(body.qr_token);
    const schedules = await loadSchedulesForRoom(room.id, user);

    if (user.role !== ROLES.ADMIN && schedules.length === 0) {
      throw new AppError(403, "Forbidden", "This room is not assigned to you");
    }

    const { data, error } = await getSupabaseService()
      .from("scans")
      .insert({
        id: scanId,
        room_id: room.id,
        staff_id: user.id,
        schedule_id: matchingScheduleId(schedules, body.scanned_at),
        scanned_at: body.scanned_at,
        checklist: body.checklist ?? null,
        note: body.note ? body.note : null,
      })
      .select(SCAN_COLUMNS)
      .single();

    if (error?.code === "23505") {
      // Another request saved the same scan id between the lookup and this insert.
      const raced = await findScan(scanId);
      if (raced) {
        return await existingForUser(raced, user);
      }
    }

    if (error || !data) {
      throw databaseError("Could not save scan", error);
    }

    const [scan] = await withPhotoUrls([data as ScanRow]);
    return { scan: scan as ScanWithPhotoUrl<ScanRow>, created: true };
  };

  sync = async (user: ScanUser, items: unknown[]): Promise<{ results: SyncItemResult[] }> => {
    const results: SyncItemResult[] = [];

    for (const [index, item] of items.entries()) {
      const rawId =
        item && typeof item === "object" && "scan_id" in item && typeof item.scan_id === "string"
          ? item.scan_id
          : null;

      const parsed = scanBodySchema.safeParse(item);
      if (!parsed.success) {
        results.push({
          index,
          scan_id: rawId,
          status: "failed",
          statusCode: 400,
          message: parsed.error.issues.map((issue) => issue.message).join("; ") || "Validation failed",
        });
        continue;
      }

      try {
        const result = await this.create(user, parsed.data);
        results.push({
          index,
          scan_id: result.scan.id,
          status: result.created ? "created" : "duplicate",
          scan: result.scan,
        });
      } catch (error) {
        if (error instanceof AppError && error.statusCode < 500) {
          results.push({
            index,
            scan_id: parsed.data.scan_id.toLowerCase(),
            status: "failed",
            statusCode: error.statusCode,
            message: error.message,
          });
          continue;
        }
        if (!(error instanceof AppError)) {
          console.error("Could not sync scan", {
            scan_id: parsed.data.scan_id,
            message: error instanceof Error ? error.message : String(error),
          });
        }
        results.push({
          index,
          scan_id: parsed.data.scan_id.toLowerCase(),
          status: "failed",
          statusCode: 500,
          message: "Could not save scan. Try syncing again later.",
        });
      }
    }

    return { results };
  };

  listMine = async (user: ScanUser): Promise<ScanWithPhotoUrl<ScanWithRoom>[]> => {
    const { data, error } = await getSupabaseService()
      .from("scans")
      .select(`${SCAN_COLUMNS}, room:rooms (name, floor)`)
      .eq("staff_id", user.id)
      .order("scanned_at", { ascending: false });

    if (error) {
      throw databaseError("Could not load scan history", error);
    }

    const scans = (data ?? []).map((row) => {
      const { room, ...scan } = row as ScanRow & {
        room: { name: string; floor: number } | { name: string; floor: number }[] | null;
      };
      return {
        ...scan,
        room: Array.isArray(room) ? (room[0] ?? null) : room,
      };
    });

    return withPhotoUrls(scans);
  };
}

export default new ScansService();
