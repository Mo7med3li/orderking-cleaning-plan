import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import {
  getTimeZone,
  getZonedDay,
  getZonedNow,
  localDayRangeUtc,
  scheduleAppliesToday,
  scheduleStatus,
  type ScanTime,
} from "../../rooms/services/room-status";
import type { OverdueQuery } from "../schema/reports.validation";

export type OverdueItem = {
  date: string;
  room: { id: string; name: string; floor: number };
  schedule: { id: string; start_time: string; end_time: string };
  staff: { id: string; name: string } | null;
  status: "overdue";
};

type ScheduleRow = {
  id: string;
  room_id: string;
  staff_id: string | null;
  start_time: string;
  end_time: string;
  days_of_week: number[] | null;
  is_active: boolean;
};

type RoomRow = { id: string; name: string; floor: number };

function fail(message: string, error: { code?: string; message?: string }): never {
  console.error(message, { code: error.code, message: error.message });
  throw new AppError(500, "Internal Server Error", message);
}

function addDays(date: string, days: number): string {
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

function listDates(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    dates.push(date);
  }
  return dates;
}

class OverdueService {
  list = async (query: OverdueQuery): Promise<{ from: string; to: string; items: OverdueItem[] }> => {
    const service = getSupabaseService();
    const timeZone = getTimeZone();
    const now = getZonedNow(new Date(), timeZone);

    const to = query.to ?? query.from ?? now.date;
    const from = query.from ?? to;
    if (from > to) {
      throw new AppError(400, "Bad Request", "from must be on or before to");
    }
    const dates = listDates(from, to).filter((date) => date <= now.date);
    if (dates.length > 31) {
      throw new AppError(400, "Bad Request", "Date range can include at most 31 days");
    }
    if (dates.length === 0) {
      return { from, to, items: [] };
    }

    const { data: roomData, error: roomError } = await service
      .from("rooms")
      .select("id, name, floor")
      .eq("is_active", true);
    if (roomError) fail("Could not load rooms", roomError);
    const rooms = new Map(((roomData ?? []) as RoomRow[]).map((room) => [room.id, room]));

    const { data: scheduleData, error: scheduleError } = await service
      .from("cleaning_schedules")
      .select("id, room_id, staff_id, start_time, end_time, days_of_week, is_active")
      .eq("is_active", true);
    if (scheduleError) fail("Could not load schedules", scheduleError);
    const schedules = ((scheduleData ?? []) as ScheduleRow[]).filter((schedule) => rooms.has(schedule.room_id));

    const { data: profileData, error: profileError } = await service.from("profiles").select("id, name");
    if (profileError) fail("Could not load staff", profileError);
    const staffNames = new Map(
      ((profileData ?? []) as { id: string; name: string }[]).map((profile) => [profile.id, profile.name]),
    );

    const rangeStart = localDayRangeUtc(getZonedDay(dates[0] as string, timeZone)).from;
    const rangeEnd = localDayRangeUtc(getZonedDay(dates[dates.length - 1] as string, timeZone)).to;
    const { data: scanData, error: scanError } = await service
      .from("scans")
      .select("room_id, scanned_at")
      .gte("scanned_at", rangeStart)
      .lt("scanned_at", rangeEnd);
    if (scanError) fail("Could not load scans", scanError);
    const scans = (scanData ?? []) as ScanTime[];

    const items: OverdueItem[] = [];
    for (const date of dates) {
      const day = getZonedDay(date, timeZone);
      // Past days have fully ended, so any unscanned window on them is overdue.
      const dayNow = date < now.date ? { ...day, minutes: 24 * 60 } : { ...day, minutes: now.minutes };

      for (const schedule of schedules) {
        if (!scheduleAppliesToday(schedule, day.weekday)) continue;
        const roomScans = scans.filter((scan) => scan.room_id === schedule.room_id);
        if (scheduleStatus(schedule, roomScans, dayNow, timeZone) !== "overdue") continue;

        const room = rooms.get(schedule.room_id) as RoomRow;
        items.push({
          date,
          room: { id: room.id, name: room.name, floor: room.floor },
          schedule: { id: schedule.id, start_time: schedule.start_time, end_time: schedule.end_time },
          staff:
            schedule.staff_id && staffNames.has(schedule.staff_id)
              ? { id: schedule.staff_id, name: staffNames.get(schedule.staff_id) as string }
              : null,
          status: "overdue",
        });
      }
    }

    items.sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.room.floor - b.room.floor ||
        a.room.name.localeCompare(b.room.name) ||
        a.schedule.start_time.localeCompare(b.schedule.start_time),
    );

    return { from, to, items };
  };
}

export default new OverdueService();
