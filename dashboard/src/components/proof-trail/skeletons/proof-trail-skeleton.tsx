import { Skeleton } from "@/components/skeleton";

export function ProofTrailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading proof trail" className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Skeleton className="h-11 rounded-none" />
        <div className="space-y-2 p-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-12" />
          ))}
        </div>
      </div>
    </div>
  );
}
