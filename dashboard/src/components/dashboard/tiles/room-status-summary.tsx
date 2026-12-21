import type { Overview } from "@/apis/overview.api";
import { Badge } from "@/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/card";

/** Smaller summary of today's room statuses: due, done, and overdue. */
export function RoomStatusSummary({ overview }: { overview: Overview }) {
  const total = overview.dueRooms + overview.doneRooms + overview.overdueRooms;
  const items = [
    { label: "Due", value: overview.dueRooms, tone: "brand" as const, bar: "bg-brand" },
    { label: "Done", value: overview.doneRooms, tone: "success" as const, bar: "bg-emerald-500" },
    { label: "Overdue", value: overview.overdueRooms, tone: "error" as const, bar: "bg-red-500" },
  ];

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Room status today</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {total === 1 ? "1 active room" : `${total} active rooms`} with a status for today
          </p>
        </div>
      </CardHeader>
      <CardContent>
        {total > 0 ? (
          <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            {items.map((item) =>
              item.value > 0 ? (
                <span key={item.label} className={item.bar} style={{ width: `${(item.value / total) * 100}%` }} />
              ) : null,
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No active rooms have a status for today.</p>
        )}

        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <div key={item.label} className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
              <dt>
                <Badge tone={item.tone} dot>
                  {item.label}
                </Badge>
              </dt>
              <dd className="text-xl font-bold text-navy tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
