import { apiRequest } from "./client";

export type RoomStatus = "due" | "done" | "overdue";

export type RoomSchedule = {
  id: string;
  room_id: string;
  staff_id: string | null;
  start_time: string;
  end_time: string;
  days_of_week: number[] | null;
  is_active: boolean;
  /** Null when this schedule does not apply today. */
  status: RoomStatus | null;
};

export type RoomWithStatus = {
  id: string;
  name: string;
  floor: number;
  qr_token: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  status: RoomStatus;
  schedules: RoomSchedule[];
};

/** Rooms visible to the signed-in user, with today's status calculated by the API. */
export function listMyRoomsApi(token: string) {
  return apiRequest<RoomWithStatus[]>("/rooms", { token });
}
