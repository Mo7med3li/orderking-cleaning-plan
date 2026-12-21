import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import { ROLES } from "../../../common/enums/roles.enum";
import type { CreateScheduleBody, UpdateScheduleBody } from "../schema/rooms.validation";
import { SCHEDULE_COLUMNS, type ScheduleRow } from "./rooms.service";

async function assertRoomExists(roomId: string) {
  const { data, error } = await getSupabaseService()
    .from("rooms")
    .select("id")
    .eq("id", roomId)
    .maybeSingle();

  if (error) {
    throw new AppError(500, "Internal Server Error", "Could not load room");
  }
  if (!data) {
    throw new AppError(404, "Not Found", "Room not found");
  }
}

async function assertStaffAssignable(staffId: string | null | undefined) {
  if (!staffId) {
    return;
  }

  const { data, error } = await getSupabaseService()
    .from("profiles")
    .select("id, role")
    .eq("id", staffId)
    .maybeSingle();

  if (error) {
    throw new AppError(500, "Internal Server Error", "Could not load staff member");
  }
  if (!data || data.role !== ROLES.STAFF) {
    throw new AppError(400, "Bad Request", "Assigned user must be a cleaning staff member");
  }
}

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

class SchedulesService {
  create = async (roomId: string, body: CreateScheduleBody): Promise<ScheduleRow> => {
    await assertRoomExists(roomId);
    await assertStaffAssignable(body.staff_id);

    const { data, error } = await getSupabaseService()
      .from("cleaning_schedules")
      .insert({
        room_id: roomId,
        staff_id: body.staff_id ?? null,
        start_time: normalizeTime(body.start_time),
        end_time: normalizeTime(body.end_time),
        days_of_week: body.days_of_week ?? null,
      })
      .select(SCHEDULE_COLUMNS)
      .single();

    if (error || !data) {
      throw new AppError(500, "Internal Server Error", "Could not create schedule");
    }
    return data as ScheduleRow;
  };

  update = async (id: string, body: UpdateScheduleBody): Promise<ScheduleRow> => {
    const service = getSupabaseService();
    const { data: existing, error: loadError } = await service
      .from("cleaning_schedules")
      .select(SCHEDULE_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (loadError) {
      throw new AppError(500, "Internal Server Error", "Could not load schedule");
    }
    if (!existing) {
      throw new AppError(404, "Not Found", "Schedule not found");
    }

    const current = existing as ScheduleRow;
    const start = normalizeTime(body.start_time ?? current.start_time);
    const end = normalizeTime(body.end_time ?? current.end_time);
    if (end <= start) {
      throw new AppError(400, "Bad Request", "End time must be after start time");
    }

    if (body.staff_id !== undefined) {
      await assertStaffAssignable(body.staff_id);
    }

    const changes: Record<string, unknown> = {};
    if (body.staff_id !== undefined) changes.staff_id = body.staff_id;
    if (body.start_time !== undefined) changes.start_time = start;
    if (body.end_time !== undefined) changes.end_time = end;
    if (body.days_of_week !== undefined) changes.days_of_week = body.days_of_week;
    if (body.is_active !== undefined) changes.is_active = body.is_active;

    const { data, error } = await service
      .from("cleaning_schedules")
      .update(changes)
      .eq("id", id)
      .select(SCHEDULE_COLUMNS)
      .maybeSingle();

    if (error) {
      throw new AppError(500, "Internal Server Error", "Could not update schedule");
    }
    if (!data) {
      throw new AppError(404, "Not Found", "Schedule not found");
    }
    return data as ScheduleRow;
  };
}

export default new SchedulesService();
