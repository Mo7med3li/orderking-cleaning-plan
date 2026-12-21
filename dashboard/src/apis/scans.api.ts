import { fetchData } from "@/axios/api-client";

export function listScansApi(query = "") {
  return fetchData<unknown>(`/scans${query}`);
}
