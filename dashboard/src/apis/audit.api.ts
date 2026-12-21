import { fetchData } from "@/axios/api-client";

export function verifyAuditApi() {
  return fetchData<unknown>("/audit/verify");
}
