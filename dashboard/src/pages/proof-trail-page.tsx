import { useMemo, useState } from "react";
import { AlertCircle, ClipboardCheck, SearchX } from "lucide-react";
import type { ProofTrailItem } from "@/apis/scans.api";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { AuditVerification } from "@/components/proof-trail/audit-verification";
import {
  dateRangeError,
  emptyProofTrailFilters,
  hasProofTrailFilters,
  type ProofTrailFilters,
} from "@/components/proof-trail/filters/proof-trail-filter-state";
import { ProofTrailFiltersBar } from "@/components/proof-trail/filters/proof-trail-filters";
import { ScanDetailsModal } from "@/components/proof-trail/modals/scan-details-modal";
import { ProofTrailSkeleton } from "@/components/proof-trail/skeletons/proof-trail-skeleton";
import { ProofTrailTable } from "@/components/proof-trail/tables/proof-trail-table";
import { useProofTrail } from "@/hooks/use-proof-trail";
import { useRooms } from "@/hooks/use-rooms";
import { useStaff } from "@/hooks/use-staff";
import { cn } from "@/lib/utils";

export function ProofTrailPage() {
  const [filters, setFilters] = useState<ProofTrailFilters>(emptyProofTrailFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const roomsQuery = useRooms();
  const staffQuery = useStaff();
  const rangeError = dateRangeError(filters);

  const query = useMemo(
    () => ({
      roomId: filters.roomId || undefined,
      staffId: filters.staffId || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      page,
    }),
    [filters, page],
  );
  const trailQuery = useProofTrail(query, !rangeError);
  const data = trailQuery.data;

  const selected = useMemo(() => {
    if (!selectedId || !data) return null;
    return data.items.find((item) => item.id === selectedId) ?? null;
  }, [data, selectedId]);

  function changeFilters(next: ProofTrailFilters) {
    setFilters(next);
    setPage(1);
  }

  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const filtersActive = hasProofTrailFilters(filters);
  const initialLoading = trailQuery.isPending && !rangeError;

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow="Records"
        title="Proof trail"
        description="Review recorded cleanings and verify the audit trail."
      />

      <AuditVerification />

      <ProofTrailFiltersBar
        filters={filters}
        rooms={roomsQuery.data ?? []}
        staff={staffQuery.data ?? []}
        roomsError={roomsQuery.isError}
        staffError={staffQuery.isError}
        onRetryRooms={() => void roomsQuery.refetch()}
        onRetryStaff={() => void staffQuery.refetch()}
        onChange={changeFilters}
      />

      {rangeError ? (
        <EmptyState
          icon={<AlertCircle className="size-6" />}
          title="Check the date range"
          description="From date must be on or before to date. Change the dates to load the proof trail."
        />
      ) : null}

      {initialLoading ? <ProofTrailSkeleton /> : null}

      {!rangeError && trailQuery.isError && !data ? (
        <EmptyState
          icon={<AlertCircle className="size-6" />}
          title="Could not load the proof trail"
          description="The proof trail request failed. Retry, or check that the API is running."
          action={
            <Button loading={trailQuery.isFetching} onClick={() => void trailQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : null}

      {!rangeError && data ? (
        <>
          {trailQuery.isError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
            >
              <span>Could not refresh the proof trail. The records below are from the last successful load.</span>
              <Button variant="outline" size="sm" onClick={() => void trailQuery.refetch()}>
                Retry
              </Button>
            </div>
          ) : null}

          {data.total === 0 ? (
            filtersActive ? (
              <EmptyState
                icon={<SearchX className="size-6" />}
                title="No scans match these filters"
                description="Clear a filter to see more records."
                action={
                  <Button variant="outline" onClick={() => changeFilters(emptyProofTrailFilters)}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<ClipboardCheck className="size-6" />}
                title="No scans recorded yet"
                description="Scans recorded by staff will appear here."
              />
            )
          ) : data.items.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title="This page has no scans"
              description="The records may have changed. Go back to the first page."
              action={
                <Button variant="outline" onClick={() => setPage(1)}>
                  First page
                </Button>
              }
            />
          ) : (
            <div className={cn("space-y-0 transition-opacity", trailQuery.isPlaceholderData && "opacity-60")}>
              <ProofTrailTable
                items={data.items}
                onDetails={(item: ProofTrailItem) => setSelectedId(item.id)}
                reloadKey={trailQuery.dataUpdatedAt}
              />
              <Pagination
                className="rounded-b-2xl border border-t-0 border-border bg-card"
                page={data.page}
                pageCount={pageCount}
                total={data.total}
                pageSize={data.pageSize}
                disabled={trailQuery.isPlaceholderData}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      ) : null}

      <ScanDetailsModal
        scan={selected}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        onReload={() => void trailQuery.refetch()}
        reloadKey={trailQuery.dataUpdatedAt}
      />
    </section>
  );
}
