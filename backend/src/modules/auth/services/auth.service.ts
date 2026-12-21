import { ROLES } from "../../../common/enums/roles.enum";
import { getSupabaseAnon, getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import type {
  ForgotPasswordBody,
  LoginBody,
  RegisterBody,
} from "../schema/auth.validation";
import {
  loadProfileOrThrow,
  toPublicUser,
  type PublicUser,
} from "./profile.helper";

export type AuthLoginResult = {
  accessToken: string;
  user: PublicUser;
};

/**
 * Auth business rules. HTTP stays in auth.routes.ts; Supabase calls live here.
 * Supabase Auth hashes and verifies passwords. This service never stores them.
 */
class AuthService {
  /**
   * Creates an Auth user (service role) and a staff profile.
   * A role sent by the client is not accepted.
   */
  register = async (body: RegisterBody): Promise<AuthLoginResult> => {
    const service = getSupabaseService();

    const { data, error } = await service.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { name: body.name },
    });

    if (error || !data.user) {
      const message = error?.message.toLowerCase() ?? "";
      const duplicate =
        error?.code === "email_exists" ||
        message.includes("already") ||
        message.includes("registered");

      if (duplicate) {
        throw new AppError(409, "Conflict", "An account with this email already exists");
      }

      throw new AppError(400, "Bad Request", error?.message ?? "Could not register user");
    }

    const { error: profileError } = await service.from("profiles").upsert(
      {
        id: data.user.id,
        name: body.name,
        role: ROLES.STAFF,
      },
      { onConflict: "id" },
    );

    if (profileError) {
      const { error: cleanupError } = await service.auth.admin.deleteUser(data.user.id);
      if (cleanupError) {
        console.error("Could not remove user after profile setup failed", {
          userId: data.user.id,
          message: cleanupError.message,
        });
      }
      throw new AppError(500, "Internal Server Error", "Could not create user profile");
    }

    // Issue a session the same way login does so the client gets a JWT immediately.
    return this.login({ email: body.email, password: body.password });
  };

  /**
   * Verifies email/password with Supabase Auth and returns the access JWT + profile.
   */
  login = async (body: LoginBody): Promise<AuthLoginResult> => {
    const anon = getSupabaseAnon();
    const service = getSupabaseService();

    const { data, error } = await anon.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });

    if (error || !data.session || !data.user) {
      if (error && (error.status === undefined || error.status >= 500)) {
        throw new AppError(502, "Bad Gateway", "Could not reach the authentication service. Try again later.");
      }
      throw new AppError(401, "Unauthorized", "Invalid email or password");
    }

    const profile = await loadProfileOrThrow(service, data.user.id);
    const email = data.user.email ?? body.email;

    return {
      accessToken: data.session.access_token,
      user: toPublicUser(profile, email),
    };
  };

  /**
   * Triggers Supabase password-reset email.
   * Always returns the same message so we do not leak whether the email exists.
   */
  forgotPassword = async (
    body: ForgotPasswordBody,
  ): Promise<{ message: string }> => {
    const anon = getSupabaseAnon();
    const redirectTo = process.env.PASSWORD_RESET_REDIRECT_URL;

    const { error } = await anon.auth.resetPasswordForEmail(body.email, {
      redirectTo: redirectTo || undefined,
    });

    if (error) {
      // Supabase can reject delivery, rate-limit sending, or reject a recipient only
      // when an account exists. An error response would reveal that the email is registered,
      // so the caller gets the neutral message and the failure is logged for diagnosis.
      console.error("Password reset email was not sent", {
        status: error.status,
        code: error.code,
        message: error.message,
      });
    }

    return {
      message:
        "If an account exists for that email, password reset instructions have been sent.",
    };
  };

  /**
   * Returns the authenticated user's public profile (caller must run authMiddleware first).
   */
  me = async (authUser: { id: string; email: string }): Promise<PublicUser> => {
    const service = getSupabaseService();
    const profile = await loadProfileOrThrow(service, authUser.id);
    return toPublicUser(profile, authUser.email);
  };
}

export default new AuthService();
