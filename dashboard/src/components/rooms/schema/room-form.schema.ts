import { z } from "zod";

export const roomFormSchema = z.object({
  name: z.string().trim().min(1, "Room name is required").max(120, "Room name is too long"),
  floor: z
    .string()
    .trim()
    .min(1, "Floor is required")
    .refine((value) => /^-?\d+$/.test(value), "Floor must be a whole number"),
  is_active: z.boolean(),
});

export type RoomFormValues = z.infer<typeof roomFormSchema>;
