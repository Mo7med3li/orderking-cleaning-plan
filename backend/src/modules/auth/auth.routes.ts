import type { FastifyInstance } from "fastify";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import { AppError } from "../../utils/response/error.response";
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

  app.get("/me", { preHandler: authMiddleware }, async (request) => {
    if (!request.authUser) {
      throw new AppError(401, "Unauthorized", "Authentication required");
    }
    return authService.me(request.authUser);
  });
}
