import { z } from "zod";
import { generalFieldsSchema } from "../../../common/schema/general-fields.schema";

export const registerSchema = {
  body: z.object({
    name: generalFieldsSchema.name,
    email: generalFieldsSchema.email,
    password: generalFieldsSchema.password,
  }),
};

export const loginSchema = {
  body: z.object({
    email: generalFieldsSchema.email,
    password: z.string().min(1, "Password is required"),
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: generalFieldsSchema.email,
  }),
};

export type RegisterBody = z.infer<typeof registerSchema.body>;
export type LoginBody = z.infer<typeof loginSchema.body>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordSchema.body>;
