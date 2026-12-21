import { fetchData } from "@/axios/api-client";

export function listStaffApi() {
  return fetchData<unknown>("/staff");
}
