import { apiRequest } from "./client";

/** Today's rooms request. Response types are filled in during the mobile rooms step. */
export function listMyRoomsApi(token: string) {
  return apiRequest<unknown>("/rooms", { token });
}
