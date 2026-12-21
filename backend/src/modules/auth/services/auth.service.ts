import { AppError } from "../../../utils/response/error.response";
import type { ForgotPasswordBody, LoginBody, RegisterBody } from "../schema/auth.validation";

/** Auth stubs — wired to Supabase in the auth step. */
class AuthService {
  register = async (_body: RegisterBody) => {
    throw new AppError(501, "Not Implemented", "POST /auth/register not wired yet");
  };

  login = async (_body: LoginBody) => {
    throw new AppError(501, "Not Implemented", "POST /auth/login not wired yet");
  };

  forgotPassword = async (_body: ForgotPasswordBody) => {
    throw new AppError(501, "Not Implemented", "POST /auth/forgot-password not wired yet");
  };

  me = async () => {
    throw new AppError(501, "Not Implemented", "GET /auth/me not wired yet");
  };
}

export default new AuthService();
