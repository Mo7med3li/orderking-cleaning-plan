import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listScansApi, type ProofTrailQuery } from "@/apis/scans.api";
import { logApiFailure } from "@/lib/api-error";

export const proofTrailQueryKey = ["proof-trail"] as const;

export function useProofTrail(query: ProofTrailQuery, enabled = true) {
  return useQuery({
    queryKey: [...proofTrailQueryKey, query],
    queryFn: async () => {
      try {
        return await listScansApi(query);
      } catch (error) {
        logApiFailure("Could not load the proof trail.", error);
        throw error;
      }
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}
