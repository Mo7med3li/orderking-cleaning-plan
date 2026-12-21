import { Link } from "@tanstack/react-router";
import { AlertCircle, Radio, ScanLine } from "lucide-react";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Skeleton } from "@/components/skeleton";
import { formatDateTime } from "@/components/proof-trail/checklist";
import { useLiveScans, type LiveFeedStatus } from "@/hooks/use-live-scans";
import { cn } from "@/lib/utils";

function statusBadge(status: LiveFeedStatus) {
  if (status === "live") {
    return (
      <Badge tone="success" dot>
        Live
      </Badge>
    );
  }
  if (status === "connecting") {
    return (
      <Badge tone="neutral" dot>
        Connecting
      </Badge>
    );
  }
  return (
    <Badge tone="warning" dot>
      Live updates unavailable
    </Badge>
  );
}

/** Shows the newest scans and updates when a new scan is saved. */
export function LiveScanFeed() {
  const { scansQuery, items, status, arrivedIds, reconnect } = useLiveScans();

  return (
    <section
      className="rounded-2xl border border-border bg-card p-4 sm:p-5"
      aria-labelledby="live-scan-feed-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Radio className="size-5" aria-hidden />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="live-scan-feed-title" className="text-base font-semibold text-navy">
                Live scan feed
              </h2>
              {statusBadge(status)}
            </div>
            <p className="text-sm text-muted-foreground">
              New scans appear here as staff record them, including scans synced after being offline.
            </p>
          </div>
        </div>
        <Link to="/proof-trail" className="text-sm font-semibold text-brand hover:underline">
          Open proof trail
        </Link>
      </div>

      {status === "not-configured" ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950" role="status">
          Live updates are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the dashboard environment.
          The list below shows the latest saved scans.
        </p>
      ) : null}

      {status === "unavailable" ? (
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
          role="alert"
        >
          <span>Could not connect to live updates. The list below shows the latest saved scans.</span>
          <Button variant="outline" size="sm" onClick={reconnect}>
            Reconnect
          </Button>
        </div>
      ) : null}

      {scansQuery.isPending ? (
        <div className="mt-4 space-y-2" aria-busy="true" aria-label="Loading recent scans">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </div>
      ) : null}

      {scansQuery.isError && items.length === 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-950" role="alert">
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4" aria-hidden />
            Could not load recent scans.
          </span>
          <Button
            variant="outline"
            size="sm"
            loading={scansQuery.isFetching}
            onClick={() => void scansQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {scansQuery.isError && items.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-950" role="alert">
          <span>Could not refresh recent scans. The scans below are from the last successful load.</span>
          <Button variant="outline" size="sm" onClick={() => void scansQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      {!scansQuery.isPending && !scansQuery.isError && items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
          No scans have been recorded yet.
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul className="mt-4 divide-y divide-border" aria-live="polite">
          {items.map((scan) => {
            const isNew = arrivedIds.includes(scan.id);
            return (
              <li
                key={scan.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 px-2 py-3",
                  isNew && "rounded-lg bg-brand-soft",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-brand">
                    <ScanLine className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy">
                      {scan.room?.name ?? "Unknown room"}
                      {scan.room ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">Floor {scan.room.floor}</span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {scan.staff?.name ?? "Unknown staff"} · {formatDateTime(scan.scanned_at)}
                    </p>
                  </div>
                </div>
                {isNew ? <Badge tone="brand">New</Badge> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
