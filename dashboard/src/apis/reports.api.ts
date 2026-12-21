import { fetchData } from "@/axios/api-client";

export function getOverdueApi() {
  return fetchData<unknown>("/reports/overdue");
}
