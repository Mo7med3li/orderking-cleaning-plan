import { z } from "zod";

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use HH:MM");

export const scheduleFormSchema = z
  .object({
    staff_id: z.string(),
    start_time: timeSchema,
    end_time: timeSchema,
    every_day: z.boolean(),
    days_of_week: z.array(z.number().int().min(0).max(6)),
    is_active: z.boolean(),
  })
  .refine((value) => value.end_time > value.start_time, {
    message: "End time must be after start time",
    path: ["end_time"],
  })
  .refine((value) => value.every_day || value.days_of_week.length > 0, {
    message: "Choose at least one weekday",
    path: ["days_of_week"],
  });

export type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;

export function scheduleDefaults(schedule: {
  staff_id: string | null;
  start_time: string;
  end_time: string;
  days_of_week: number[] | null;
  is_active: boolean;
} | null): ScheduleFormValues {
  const days = schedule?.days_of_week;
  return {
    staff_id: schedule?.staff_id ?? "",
    start_time: schedule ? schedule.start_time.slice(0, 5) : "08:00",
    end_time: schedule ? schedule.end_time.slice(0, 5) : "09:00",
    every_day: !days || days.length === 0,
    days_of_week: days ?? [],
    is_active: schedule?.is_active ?? true,
  };
}

export const weekdays = [
  { value: 0, short: "Sun", label: "Sunday" },
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
] as const;

export function formatDays(days: number[] | null): string {
  if (!days || days.length === 0 || days.length === 7) return "Every day";
  return [...days]
    .sort((a, b) => a - b)
    .map((day) => weekdays.find((item) => item.value === day)?.short ?? String(day))
    .join(", ");
}

export function formatTime(value: string): string {
  return value.slice(0, 5);
}
