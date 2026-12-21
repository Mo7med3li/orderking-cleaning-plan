import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listScansApi } from "@/apis/scans.api";
import { getRealtimeClient, isRealtimeConfigured } from "@/lib/supabase";
import { logApiFailure } from "@/lib/api-error";
import { overviewQueryKey } from "@/hooks/use-overview";
import { overdueQueryKey } from "@/hooks/use-overdue";
import { proofTrailQueryKey } from "@/hooks/use-proof-trail";
import { roomsQueryKey } from "@/hooks/use-rooms";

export type LiveFeedStatus = "connecting" | "live" | "unavailable" | "not-configured";

export const liveScansQueryKey = ["live-scans"] as const;

const FEED_SIZE = 5;

/** Loads the newest scans and listens for new scan rows through Supabase Realtime. */
export function useLiveScans() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LiveFeedStatus>(() =>
    isRealtimeConfigured() ? "connecting" : "not-configured",
  );
  const [attempt, setAttempt] = useState(0);
  const [arrivedIds, setArrivedIds] = useState<string[]>([]);

  const scansQuery = useQuery({
    queryKey: liveScansQueryKey,
    queryFn: async () => {
      try {
        return await listScansApi({ page: 1 });
      } catch (error) {
        logApiFailure("Could not load recent scans for the live feed.", error);
        throw error;
      }
    },
  });

  useEffect(() => {
    const client = getRealtimeClient();
    if (!client) return;

    let active = true;

    const channel = client
      .channel(`admin-scan-feed-${attempt}-${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "scans" },
        (payload) => {
          if (!active) return;
          const id = typeof payload.new?.id === "string" ? payload.new.id : undefined;
          if (id) {
            setArrivedIds((current) => (current.includes(id) ? current : [id, ...current].slice(0, FEED_SIZE)));
          }
          void queryClient.invalidateQueries({ queryKey: liveScansQueryKey });
          void queryClient.invalidateQueries({ queryKey: proofTrailQueryKey });
          void queryClient.invalidateQueries({ queryKey: overviewQueryKey });
          void queryClient.invalidateQueries({ queryKey: overdueQueryKey });
          void queryClient.invalidateQueries({ queryKey: roomsQueryKey });
        },
      )
      .subscribe((subscriptionStatus, error) => {
        if (!active) return;
        if (subscriptionStatus === "SUBSCRIBED") {
          setStatus("live");
          return;
        }
        if (
          subscriptionStatus === "CHANNEL_ERROR" ||
          subscriptionStatus === "TIMED_OUT" ||
          subscriptionStatus === "CLOSED"
        ) {
          console.warn("Live scan feed is unavailable.", { status: subscriptionStatus, message: error?.message });
          setStatus("unavailable");
        }
      });

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [attempt, queryClient]);

  return {
    scansQuery,
    items: (scansQuery.data?.items ?? []).slice(0, FEED_SIZE),
    status,
    arrivedIds,
    reconnect: () => {
      setStatus(isRealtimeConfigured() ? "connecting" : "not-configured");
      setAttempt((current) => current + 1);
    },
  };
}
