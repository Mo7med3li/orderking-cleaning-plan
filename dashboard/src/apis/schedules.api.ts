import { fetchData } from "@/axios/api-client";
import type { Schedule } from "@/apis/rooms.api";

export type CreateSchedulePayload = {
  staff_id?: string | null;
  start_time: string;
  end_time: string;
  days_of_week?: number[] | null;
};

export type UpdateSchedulePayload = {
  staff_id?: string | null;
  start_time?: string;
  end_time?: string;
  days_of_week?: number[] | null;
  is_active?: boolean;
};

export function createScheduleApi(roomId: string, payload: CreateSchedulePayload) {
  return fetchData<Schedule>(`/rooms/${roomId}/schedules`, "POST", payload);
}

export function updateScheduleApi(id: string, payload: UpdateSchedulePayload) {
  return fetchData<Schedule>(`/schedules/${id}`, "PATCH", payload);
}
