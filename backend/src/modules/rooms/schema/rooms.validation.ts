import { z } from "zod";

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Time must use HH:MM");

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

const daysSchema = z
  .array(z.number().int().min(0, "Weekday must be between 0 and 6").max(6, "Weekday must be between 0 and 6"))
  .min(1, "Choose at least one weekday")
  .nullable();

const idParams = z.object({
  id: z.string().uuid("Invalid id"),
});

export const createRoomSchema = {
  body: z.object({
    name: z.string().trim().min(1, "Room name is required").max(120, "Room name is too long"),
    floor: z.number().int("Floor must be a whole number"),
  }),
};

export const updateRoomSchema = {
  params: idParams,
  body: z
    .object({
      name: z.string().trim().min(1, "Room name is required").max(120, "Room name is too long").optional(),
      floor: z.number().int("Floor must be a whole number").optional(),
      is_active: z.boolean().optional(),
      regenerate_qr: z.boolean().optional(),
    })
    .refine(
      (body) =>
        body.name !== undefined ||
        body.floor !== undefined ||
        body.is_active !== undefined ||
        body.regenerate_qr === true,
      { message: "Provide at least one field to update" },
    ),
};

export const roomIdSchema = {
  params: idParams,
};

const scheduleFields = {
  staff_id: z.string().uuid("Invalid staff id").nullable().optional(),
  start_time: timeSchema,
  end_time: timeSchema,
  days_of_week: daysSchema.optional(),
};

export const createScheduleSchema = {
  params: idParams,
  body: z
    .object(scheduleFields)
    .refine((body) => normalizeTime(body.end_time) > normalizeTime(body.start_time), {
      message: "End time must be after start time",
      path: ["end_time"],
    }),
};

export const updateScheduleSchema = {
  params: idParams,
  body: z
    .object({
      staff_id: scheduleFields.staff_id,
      start_time: timeSchema.optional(),
      end_time: timeSchema.optional(),
      days_of_week: daysSchema.optional(),
      is_active: z.boolean().optional(),
    })
    .refine((body) => Object.values(body).some((value) => value !== undefined), {
      message: "Provide at least one field to update",
    })
    .refine(
      (body) =>
        body.start_time === undefined ||
        body.end_time === undefined ||
        normalizeTime(body.end_time) > normalizeTime(body.start_time),
      {
        message: "End time must be after start time",
        path: ["end_time"],
      },
    ),
};

export type CreateRoomBody = z.infer<typeof createRoomSchema.body>;
export type UpdateRoomBody = z.infer<typeof updateRoomSchema.body>;
export type CreateScheduleBody = z.infer<typeof createScheduleSchema.body>;
export type UpdateScheduleBody = z.infer<typeof updateScheduleSchema.body>;
export type IdParams = z.infer<typeof idParams>;
