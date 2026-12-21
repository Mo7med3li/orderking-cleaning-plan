import { apiRequest } from "./client";

export function loginApi(email: string, password: string) {
  return apiRequest<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}
