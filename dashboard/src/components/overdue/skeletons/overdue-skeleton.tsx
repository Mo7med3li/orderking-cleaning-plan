import { Skeleton } from "@/components/skeleton";

export function OverdueSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading overdue cleanings" className="overflow-hidden rounded-2xl border border-border bg-card">
      <Skeleton className="h-11 rounded-none" />
      <div className="space-y-2 p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-12" />
        ))}
      </div>
    </div>
  );
}
