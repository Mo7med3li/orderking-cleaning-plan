import { fetchData } from "@/axios/api-client";

export function getOverviewApi() {
  return fetchData<unknown>("/reports/overview");
}
