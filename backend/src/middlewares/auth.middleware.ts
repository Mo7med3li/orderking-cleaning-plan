import type { FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "../utils/response/error.response";
import { ROLES, type Role } from "../common/enums/roles.enum";

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
};

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

/** Placeholder — JWT verification lands in the auth step. */
export async function authMiddleware(
  request: FastifyRequest,
  _reply: FastifyReply,
) {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new AppError(401, "Unauthorized", "Missing or invalid Authorization header");
  }

  throw new AppError(501, "Not Implemented", "Auth middleware not connected yet");
}

/** Placeholder — admin role check lands in the auth step. */
export async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  await authMiddleware(request, reply);

  if (request.authUser?.role !== ROLES.ADMIN) {
    throw new AppError(403, "Forbidden", "Admin access only");
  }
}
