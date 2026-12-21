import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { getOverviewApi } from "@/apis/overview.api";

export const overviewQueryKey = ["reports", "overview"] as const;

/** Loads today's overview totals for the admin dashboard. */
export function useOverview() {
  return useQuery({
    queryKey: overviewQueryKey,
    queryFn: async () => {
      try {
        return await getOverviewApi();
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        console.warn("Could not load the overview.", { status: status ?? "network" });
        throw error;
      }
    },
  });
}
