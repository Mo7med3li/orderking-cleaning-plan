import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import { ROLES } from "../../../common/enums/roles.enum";
import roomsService from "../../rooms/services/rooms.service";
import {
  getTimeZone,
  getZonedNow,
  localDayRangeUtc,
  scheduleAppliesToday,
} from "../../rooms/services/room-status";

export type Overview = {
  date: string;
  cleaningsToday: number;
  overdueRooms: number;
  staffOnDuty: number;
  dueRooms: number;
  doneRooms: number;
};

function fail(message: string, error: { code?: string; message?: string }): never {
  console.error(message, { code: error.code, message: error.message });
  throw new AppError(500, "Internal Server Error", message);
}

class OverviewService {
  get = async (): Promise<Overview> => {
    const service = getSupabaseService();
    const timeZone = getTimeZone();
    const now = getZonedNow(new Date(), timeZone);
    const range = localDayRangeUtc(now);

    const { count, error: scanError } = await service
      .from("scans")
      .select("id", { count: "exact", head: true })
      .gte("scanned_at", range.from)
      .lt("scanned_at", range.to);
    if (scanError) fail("Could not count today's scans", scanError);

    // Reuse the room list status rules so overview and the rooms page agree.
    const rooms = (await roomsService.list({ id: "", role: ROLES.ADMIN })).filter((room) => room.is_active);

    const { data: scheduleData, error: scheduleError } = await service
      .from("cleaning_schedules")
      .select("room_id, staff_id, days_of_week, is_active, start_time, end_time, id")
      .eq("is_active", true);
    if (scheduleError) fail("Could not load schedules", scheduleError);

    const activeRoomIds = new Set(rooms.map((room) => room.id));
    const onDuty = new Set<string>();
    for (const schedule of (scheduleData ?? []) as Array<{
      id: string;
      room_id: string;
      staff_id: string | null;
      days_of_week: number[] | null;
      is_active: boolean;
      start_time: string;
      end_time: string;
    }>) {
      if (schedule.staff_id && activeRoomIds.has(schedule.room_id) && scheduleAppliesToday(schedule, now.weekday)) {
        onDuty.add(schedule.staff_id);
      }
    }

    return {
      date: now.date,
      cleaningsToday: count ?? 0,
      overdueRooms: rooms.filter((room) => room.status === "overdue").length,
      staffOnDuty: onDuty.size,
      dueRooms: rooms.filter((room) => room.status === "due").length,
      doneRooms: rooms.filter((room) => room.status === "done").length,
    };
  };
}

export default new OverviewService();
