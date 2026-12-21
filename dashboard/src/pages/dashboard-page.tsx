import { AlertCircle, LayoutDashboard, RefreshCw } from "lucide-react";
import { OverviewSkeleton } from "@/components/dashboard/skeletons/overview-skeleton";
import { OverviewTiles } from "@/components/dashboard/tiles/overview-tiles";
import { RoomStatusSummary } from "@/components/dashboard/tiles/room-status-summary";
import { LiveScanFeed } from "@/components/dashboard/live-scan-feed";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { useOverview } from "@/hooks/use-overview";

function formatOverviewDate(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function DashboardPage() {
  const overviewQuery = useOverview();
  const overview = overviewQuery.data;

  const refreshButton = (
    <Button
      variant="outline"
      loading={overviewQuery.isFetching && !overviewQuery.isPending}
      onClick={() => {
        void overviewQuery.refetch();
      }}
    >
      <RefreshCw className="size-4" aria-hidden />
      Refresh
    </Button>
  );

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow="Overview"
        title="Cleaning overview"
        description={
          overview
            ? `Cleaning activity for ${formatOverviewDate(overview.date)}.`
            : "See today’s cleanings, overdue rooms, and staff on duty."
        }
        actions={refreshButton}
      />

      {overviewQuery.isPending ? <OverviewSkeleton /> : null}

      {overviewQuery.isError && !overview ? (
        <EmptyState
          icon={<AlertCircle className="size-6" />}
          title="Could not load the overview"
          description="The overview request failed. Retry, or check that the API is running."
          action={
            <Button
              loading={overviewQuery.isFetching}
              onClick={() => {
                void overviewQuery.refetch();
              }}
            >
              Retry
            </Button>
          }
        />
      ) : null}

      {overview ? (
        <>
          {overviewQuery.isError ? (
            <Alert tone="error" title="Could not refresh the overview">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>The latest request failed. The numbers below are from the last successful load.</span>
                <Button
                  variant="outline"
                  size="sm"
                  loading={overviewQuery.isFetching}
                  onClick={() => {
                    void overviewQuery.refetch();
                  }}
                >
                  Retry
                </Button>
              </div>
            </Alert>
          ) : null}
          <OverviewTiles overview={overview} />
          <RoomStatusSummary overview={overview} />
        </>
      ) : null}

      <LiveScanFeed />

      {!overview && !overviewQuery.isPending && !overviewQuery.isError ? (
        <EmptyState
          icon={<LayoutDashboard className="size-6" />}
          title="No overview data"
          description="The overview response was empty. Refresh to try again."
        />
      ) : null}
    </section>
  );
}
