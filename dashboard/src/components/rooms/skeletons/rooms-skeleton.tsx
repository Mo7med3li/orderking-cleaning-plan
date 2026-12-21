import { Skeleton } from "@/components/skeleton";

export function RoomsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading rooms" className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-11" />
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Skeleton className="h-11 rounded-none" />
        <div className="space-y-2 p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-12" />
          ))}
        </div>
      </div>
    </div>
  );
}
