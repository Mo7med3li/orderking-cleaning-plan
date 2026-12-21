import { fetchData } from "@/axios/api-client";

export function updateScheduleApi(id: string, payload: unknown) {
  return fetchData<unknown>(`/schedules/${id}`, "PATCH", payload);
}
