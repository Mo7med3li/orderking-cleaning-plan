import type { FastifyReply, FastifyRequest } from "fastify";
import { getSupabaseAnon, getSupabaseService } from "../lib/supabase";
import { AppError } from "../utils/response/error.response";
import { isRole, loadProfileOrThrow } from "../modules/auth/services/profile.helper";
import { ROLES, type Role } from "../common/enums/roles.enum";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

/**
 * Fail closed: missing/invalid Bearer JWT returns 401.
 * Verifies the token with Supabase Auth, then loads profiles.role.
 */
export async function authMiddleware(
  request: FastifyRequest,
  _reply: FastifyReply,
) {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new AppError(401, "Unauthorized", "Missing or invalid Authorization header");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new AppError(401, "Unauthorized", "Missing or invalid Authorization header");
  }

  const anon = getSupabaseAnon();
  const { data, error } = await anon.auth.getUser(token);

  if (error || !data.user) {
    if (error && (error.status === undefined || error.status >= 500)) {
      throw new AppError(502, "Bad Gateway", "Could not reach the authentication service. Try again later.");
    }
    throw new AppError(401, "Unauthorized", "Invalid or expired token");
  }

  const service = getSupabaseService();
  const profile = await loadProfileOrThrow(service, data.user.id);

  if (!isRole(profile.role)) {
    throw new AppError(403, "Forbidden", "Profile has an unknown role");
  }

  request.authUser = {
    id: profile.id,
    email: data.user.email ?? "",
    name: profile.name,
    role: profile.role,
  };
}

/**
 * Admin role check. Verifies the token first.
 * Fail closed: invalid token returns 401; a non-admin returns 403.
 */
export async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  await authMiddleware(request, reply);

  if (!request.authUser) {
    throw new AppError(401, "Unauthorized", "Authentication required");
  }

  if (request.authUser.role !== ROLES.ADMIN) {
    throw new AppError(403, "Forbidden", "Admin access only");
  }
}
