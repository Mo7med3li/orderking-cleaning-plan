import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOverdueApi, type OverdueQuery } from "@/apis/reports.api";
import { logApiFailure } from "@/lib/api-error";

export const overdueQueryKey = ["reports", "overdue"] as const;

export function useOverdue(query: OverdueQuery, enabled = true) {
  return useQuery({
    queryKey: [...overdueQueryKey, query],
    queryFn: async () => {
      try {
        return await getOverdueApi(query);
      } catch (error) {
        logApiFailure("Could not load overdue cleanings.", error);
        throw error;
      }
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}
