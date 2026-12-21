import { fetchData } from "@/axios/api-client";

export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginResponse = {
  accessToken: string;
};

export function loginApi(payload: LoginPayload) {
  return fetchData<LoginResponse>("/auth/login", "POST", payload);
}

export function meApi() {
  return fetchData<{ id: string; email: string; role: string }>("/auth/me", "GET");
}
