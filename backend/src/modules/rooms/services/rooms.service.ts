import { randomBytes } from "node:crypto";
import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import { ROLES, type Role } from "../../../common/enums/roles.enum";
import type { CreateRoomBody, UpdateRoomBody } from "../schema/rooms.validation";
import {
  getTimeZone,
  getZonedNow,
  localDayRangeUtc,
  roomStatus,
  scheduleAppliesToday,
  scheduleStatus,
  type RoomStatus,
  type ScanTime,
} from "./room-status";

export type RoomRow = {
  id: string;
  name: string;
  floor: number;
  qr_token: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ScheduleRow = {
  id: string;
  room_id: string;
  staff_id: string | null;
  start_time: string;
  end_time: string;
  days_of_week: number[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type RoomWithStatus = RoomRow & {
  status: RoomStatus;
  schedules: Array<ScheduleRow & { status: RoomStatus | null }>;
};

const ROOM_COLUMNS = "id, name, floor, qr_token, is_active, created_at, updated_at";
export const SCHEDULE_COLUMNS =
  "id, room_id, staff_id, start_time, end_time, days_of_week, is_active, created_at, updated_at";

export function generateQrToken(): string {
  return randomBytes(18).toString("base64url");
}

function databaseError(message: string): AppError {
  console.error(message);
  return new AppError(500, "Internal Server Error", message);
}

async function insertRoomWithToken(body: CreateRoomBody): Promise<RoomRow> {
  const service = getSupabaseService();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data, error } = await service
      .from("rooms")
      .insert({ name: body.name, floor: body.floor, qr_token: generateQrToken() })
      .select(ROOM_COLUMNS)
      .single();

    if (!error && data) {
      return data as RoomRow;
    }
    if (error?.code !== "23505") {
      throw databaseError("Could not create room");
    }
  }

  throw databaseError("Could not generate a unique QR token");
}

async function updateRoomWithToken(
  id: string,
  changes: Record<string, unknown>,
  regenerate: boolean,
): Promise<RoomRow> {
  const service = getSupabaseService();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const payload = regenerate ? { ...changes, qr_token: generateQrToken() } : changes;
    const { data, error } = await service
      .from("rooms")
      .update(payload)
      .eq("id", id)
      .select(ROOM_COLUMNS)
      .maybeSingle();

    if (error?.code === "23505" && regenerate) {
      continue;
    }
    if (error) {
      throw databaseError("Could not update room");
    }
    if (!data) {
      throw new AppError(404, "Not Found", "Room not found");
    }
    return data as RoomRow;
  }

  throw databaseError("Could not generate a unique QR token");
}

class RoomsService {
  list = async (user: { id: string; role: Role }): Promise<RoomWithStatus[]> => {
    const service = getSupabaseService();
    const isAdmin = user.role === ROLES.ADMIN;

    let scheduleQuery = service
      .from("cleaning_schedules")
      .select(SCHEDULE_COLUMNS)
      .order("start_time", { ascending: true });

    if (!isAdmin) {
      scheduleQuery = scheduleQuery.eq("staff_id", user.id).eq("is_active", true);
    }

    const { data: scheduleData, error: scheduleError } = await scheduleQuery;
    if (scheduleError) {
      throw databaseError("Could not load schedules");
    }
    const schedules = (scheduleData ?? []) as ScheduleRow[];

    let roomQuery = service
      .from("rooms")
      .select(ROOM_COLUMNS)
      .order("floor", { ascending: true })
      .order("name", { ascending: true });

    if (!isAdmin) {
      const roomIds = [...new Set(schedules.map((schedule) => schedule.room_id))];
      if (roomIds.length === 0) {
        return [];
      }
      roomQuery = roomQuery.in("id", roomIds).eq("is_active", true);
    }

    const { data: roomData, error: roomError } = await roomQuery;
    if (roomError) {
      throw databaseError("Could not load rooms");
    }
    const rooms = (roomData ?? []) as RoomRow[];
    if (rooms.length === 0) {
      return [];
    }

    const timeZone = getTimeZone();
    const now = getZonedNow(new Date(), timeZone);
    const range = localDayRangeUtc(now);

    const { data: scanData, error: scanError } = await service
      .from("scans")
      .select("room_id, scanned_at")
      .in("room_id", rooms.map((room) => room.id))
      .gte("scanned_at", range.from)
      .lt("scanned_at", range.to);

    if (scanError) {
      throw databaseError("Could not load scans");
    }
    const scans = (scanData ?? []) as ScanTime[];

    return rooms.map((room) => {
      const roomSchedules = schedules.filter((schedule) => schedule.room_id === room.id);
      const roomScans = scans.filter((scan) => scan.room_id === room.id);
      const withStatus = roomSchedules.map((schedule) => ({
        ...schedule,
        status: scheduleAppliesToday(schedule, now.weekday)
          ? scheduleStatus(schedule, roomScans, now, timeZone)
          : null,
      }));
      const todayStatuses = withStatus
        .map((schedule) => schedule.status)
        .filter((status): status is RoomStatus => status !== null);

      return {
        ...room,
        status: roomStatus(todayStatuses),
        schedules: withStatus,
      };
    });
  };

  create = async (body: CreateRoomBody): Promise<RoomRow> => {
    return insertRoomWithToken(body);
  };

  update = async (id: string, body: UpdateRoomBody): Promise<RoomRow> => {
    const changes: Record<string, unknown> = {};
    if (body.name !== undefined) changes.name = body.name;
    if (body.floor !== undefined) changes.floor = body.floor;
    if (body.is_active !== undefined) changes.is_active = body.is_active;

    return updateRoomWithToken(id, changes, body.regenerate_qr === true);
  };
}

export default new RoomsService();
