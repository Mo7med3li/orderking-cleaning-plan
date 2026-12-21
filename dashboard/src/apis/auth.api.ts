import { fetchData } from "@/axios/api-client";

export type UserRole = "admin" | "staff";

/** Public profile returned by POST /auth/login and GET /auth/me. */
export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginResponse = {
  accessToken: string;
  user: PublicUser;
};

export function loginApi(payload: LoginPayload) {
  return fetchData<LoginResponse>("/auth/login", "POST", payload);
}

export function meApi() {
  return fetchData<PublicUser>("/auth/me", "GET");
}
