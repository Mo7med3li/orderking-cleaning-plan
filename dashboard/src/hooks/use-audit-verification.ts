import { useQuery } from "@tanstack/react-query";
import { verifyAuditApi } from "@/apis/audit.api";
import { logApiFailure } from "@/lib/api-error";

export const auditVerificationQueryKey = ["audit", "verify"] as const;

export function useAuditVerification() {
  return useQuery({
    queryKey: auditVerificationQueryKey,
    queryFn: async () => {
      try {
        return await verifyAuditApi();
      } catch (error) {
        logApiFailure("Could not verify the audit log.", error);
        throw error;
      }
    },
  });
}
