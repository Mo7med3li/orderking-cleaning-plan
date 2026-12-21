import { useQuery } from "@tanstack/react-query";
import { listStaffApi } from "@/apis/staff.api";
import { logApiFailure } from "@/lib/api-error";

export const staffQueryKey = ["staff"] as const;

export function useStaff() {
  return useQuery({
    queryKey: staffQueryKey,
    queryFn: async () => {
      try {
        return await listStaffApi();
      } catch (error) {
        logApiFailure("Could not load staff.", error);
        throw error;
      }
    },
  });
}
