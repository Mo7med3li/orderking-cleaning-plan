import { fetchData } from "@/axios/api-client";

export function listRoomsApi() {
  return fetchData<unknown>("/rooms");
}
