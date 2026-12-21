import { fetchData } from "@/axios/api-client";

export type RoomStatus = "done" | "overdue" | "due";

export type Schedule = {
  id: string;
  room_id: string;
  staff_id: string | null;
  start_time: string;
  end_time: string;
  days_of_week: number[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  status: RoomStatus | null;
};

export type Room = {
  id: string;
  name: string;
  floor: number;
  qr_token: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  status: RoomStatus;
  schedules: Schedule[];
};

export type CreateRoomPayload = {
  name: string;
  floor: number;
};

export type UpdateRoomPayload = {
  name?: string;
  floor?: number;
  is_active?: boolean;
  regenerate_qr?: boolean;
};

export function listRoomsApi() {
  return fetchData<Room[]>("/rooms");
}

export function createRoomApi(payload: CreateRoomPayload) {
  return fetchData<Omit<Room, "status" | "schedules">>("/rooms", "POST", payload);
}

export function updateRoomApi(id: string, payload: UpdateRoomPayload) {
  return fetchData<Omit<Room, "status" | "schedules">>(`/rooms/${id}`, "PATCH", payload);
}
