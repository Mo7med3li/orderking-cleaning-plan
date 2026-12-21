import axios from "axios";

export function apiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function apiErrorMessage(error: unknown, fallback = "Could not save. Try again."): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Could not reach the server. Check that the API is running.";
    const message = error.response.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

export function logApiFailure(action: string, error: unknown) {
  console.warn(action, { status: apiErrorStatus(error) ?? "network" });
}
