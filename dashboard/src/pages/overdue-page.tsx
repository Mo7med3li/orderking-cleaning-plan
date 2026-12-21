import { useMemo, useState } from "react";
import { AlertCircle, CalendarCheck, SearchX } from "lucide-react";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ProofExportPanel } from "@/components/overdue/export/proof-export-panel";
import {
  emptyDateRange,
  formatDate,
  overdueRangeError,
  type DateRange,
} from "@/components/overdue/filters/overdue-filter-state";
import { OverdueFilters } from "@/components/overdue/filters/overdue-filters";
import { OverdueSkeleton } from "@/components/overdue/skeletons/overdue-skeleton";
import { OverdueTable } from "@/components/overdue/tables/overdue-table";
import { PageHeader } from "@/components/page-header";
import { useOverdue } from "@/hooks/use-overdue";
import { useRooms } from "@/hooks/use-rooms";
import { cn } from "@/lib/utils";

export function OverduePage() {
  const [range, setRange] = useState<DateRange>(emptyDateRange);
  const roomsQuery = useRooms();
  const rangeError = overdueRangeError(range);

  const query = useMemo(
    () => ({
      from: range.from || undefined,
      to: range.to || undefined,
    }),
    [range],
  );
  const overdueQuery = useOverdue(query, !rangeError);
  const data = overdueQuery.data;
  const datesSelected = Boolean(range.from || range.to);
  const initialLoading = overdueQuery.isPending && !rangeError;

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow="Attention"
        title="Overdue"
        description="Find missed cleanings and export proof for a room."
      />

      <ProofExportPanel
        rooms={roomsQuery.data ?? []}
        roomsError={roomsQuery.isError}
        onRetryRooms={() => void roomsQuery.refetch()}
      />

      <div className="space-y-1">
        <h2 className="text-base font-semibold text-navy">Overdue cleanings</h2>
        {data && !rangeError ? (
          <p className="text-sm text-muted-foreground">
            {data.from === data.to
              ? `Showing ${formatDate(data.from)}.`
              : `Showing ${formatDate(data.from)} to ${formatDate(data.to)}.`}{" "}
            {data.items.length} overdue {data.items.length === 1 ? "cleaning" : "cleanings"}.
          </p>
        ) : null}
      </div>

      <OverdueFilters range={range} onChange={setRange} />

      {rangeError ? (
        <EmptyState
          icon={<AlertCircle className="size-6" />}
          title="Check the date range"
          description={`${rangeError}. Change the dates to load overdue cleanings.`}
        />
      ) : null}

      {initialLoading ? <OverdueSkeleton /> : null}

      {!rangeError && overdueQuery.isError && !data ? (
        <EmptyState
          icon={<AlertCircle className="size-6" />}
          title="Could not load overdue cleanings"
          description="The overdue request failed. Retry, or check that the API is running."
          action={
            <Button loading={overdueQuery.isFetching} onClick={() => void overdueQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : null}

      {!rangeError && data ? (
        <>
          {overdueQuery.isError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
            >
              <span>Could not refresh overdue cleanings. The items below are from the last successful load.</span>
              <Button variant="outline" size="sm" onClick={() => void overdueQuery.refetch()}>
                Retry
              </Button>
            </div>
          ) : null}

          {data.items.length === 0 ? (
            datesSelected ? (
              <EmptyState
                icon={<SearchX className="size-6" />}
                title="No overdue cleanings in these dates"
                description="Choose different dates, or clear the dates to see today."
                action={
                  <Button variant="outline" onClick={() => setRange(emptyDateRange)}>
                    Clear dates
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<CalendarCheck className="size-6" />}
                title="No overdue cleanings today"
                description="Scheduled cleanings that ended without a scan will appear here."
              />
            )
          ) : (
            <div className={cn("transition-opacity", overdueQuery.isPlaceholderData && "opacity-60")}>
              <OverdueTable items={data.items} />
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
