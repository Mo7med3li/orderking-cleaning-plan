import { fetchData } from "@/axios/api-client";

export type AuditVerification = {
  valid: boolean;
  checked: number;
  brokenAt: number | null;
};

export function verifyAuditApi() {
  return fetchData<AuditVerification>("/audit/verify");
}
