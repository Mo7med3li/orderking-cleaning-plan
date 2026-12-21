import type { FastifyInstance } from "fastify";
import { validate } from "../../middlewares/validation.middleware";
import authService from "./services/auth.service";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  type ForgotPasswordBody,
  type LoginBody,
  type RegisterBody,
} from "./schema/auth.validation";

export async function authRoutes(app: FastifyInstance) {
  app.post<{ Body: RegisterBody }>(
    "/register",
    { preHandler: validate({ body: registerSchema.body }) },
    async (request) => authService.register(request.body),
  );

  app.post<{ Body: LoginBody }>(
    "/login",
    { preHandler: validate({ body: loginSchema.body }) },
    async (request) => authService.login(request.body),
  );

  app.post<{ Body: ForgotPasswordBody }>(
    "/forgot-password",
    { preHandler: validate({ body: forgotPasswordSchema.body }) },
    async (request) => authService.forgotPassword(request.body),
  );

  app.get("/me", async () => authService.me());
}
