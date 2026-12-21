import { apiRequest } from "./client";

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: "staff" | "admin";
};

export type LoginResult = {
  accessToken: string;
  user: PublicUser;
};

export function loginApi(email: string, password: string) {
  return apiRequest<LoginResult>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function registerApi(name: string, email: string, password: string) {
  return apiRequest<LoginResult>("/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
}

export function forgotPasswordApi(email: string) {
  return apiRequest<{ message: string }>("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export function meApi(token: string) {
  return apiRequest<PublicUser>("/auth/me", { token });
}
