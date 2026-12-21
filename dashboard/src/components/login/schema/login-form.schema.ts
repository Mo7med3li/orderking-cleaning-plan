import { z } from "zod";

/** Validates the admin login form before POST /auth/login. */
export const loginFormSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
