export type RoomStatus = "done" | "due" | "overdue";

export type ScheduleWindow = {
  id: string;
  start_time: string;
  end_time: string;
  days_of_week: number[] | null;
  is_active: boolean;
};

export type ScanTime = {
  room_id: string;
  scanned_at: string;
};

type ZonedNow = {
  date: string;
  weekday: number;
  minutes: number;
  offsetMinutes: number;
};

const weekdayIndex: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getTimeZone(): string {
  return process.env.APP_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function partsInZone(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return parts;
}

export function getZonedNow(now: Date, timeZone: string): ZonedNow {
  const parts = partsInZone(now, timeZone);
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: weekdayIndex[parts.weekday ?? "Sun"] ?? 0,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    offsetMinutes: Math.round((asUtc - Math.floor(now.getTime() / 1000) * 1000) / 60000),
  };
}

function timeToMinutes(value: string): number {
  const [hours = "0", minutes = "0"] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

export function scheduleAppliesToday(schedule: ScheduleWindow, weekday: number): boolean {
  if (!schedule.is_active) {
    return false;
  }
  if (!schedule.days_of_week || schedule.days_of_week.length === 0) {
    return true;
  }
  return schedule.days_of_week.includes(weekday);
}

function localDateAndMinutes(iso: string, timeZone: string) {
  const parts = partsInZone(new Date(iso), timeZone);
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute) + Number(parts.second) / 60,
  };
}

export function scheduleStatus(
  schedule: ScheduleWindow,
  scans: ScanTime[],
  now: ZonedNow,
  timeZone: string,
): RoomStatus {
  const start = timeToMinutes(schedule.start_time);
  const end = timeToMinutes(schedule.end_time);

  const scanned = scans.some((scan) => {
    const local = localDateAndMinutes(scan.scanned_at, timeZone);
    return local.date === now.date && local.minutes >= start && local.minutes <= end;
  });

  if (scanned) {
    return "done";
  }
  if (now.minutes > end) {
    return "overdue";
  }
  return "due";
}

export function roomStatus(statuses: RoomStatus[]): RoomStatus {
  if (statuses.length === 0) {
    return "due";
  }
  if (statuses.includes("overdue")) {
    return "overdue";
  }
  if (statuses.every((status) => status === "done")) {
    return "done";
  }
  return "due";
}

/**
 * Local calendar details for a YYYY-MM-DD date in the given timezone.
 * Used by reports that look at days other than today.
 */
export function getZonedDay(date: string, timeZone: string): ZonedNow {
  const [year = 1970, month = 1, day = 1] = date.split("-").map(Number);
  // Noon avoids landing on the previous or next day across timezone offsets.
  const noonUtc = new Date(Date.UTC(year, month - 1, day, 12));
  const zoned = getZonedNow(noonUtc, timeZone);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return {
    ...zoned,
    date,
    weekday,
  };
}

/** UTC range covering the local calendar day, used to load today's scans. */
export function localDayRangeUtc(now: ZonedNow): { from: string; to: string } {
  const [year = 1970, month = 1, day = 1] = now.date.split("-").map(Number);
  const start = Date.UTC(year, month - 1, day) - now.offsetMinutes * 60000;
  return {
    from: new Date(start).toISOString(),
    to: new Date(start + 24 * 60 * 60 * 1000).toISOString(),
  };
}
