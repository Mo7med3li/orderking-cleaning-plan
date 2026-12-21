import type { OverdueItem } from "@/apis/reports.api";
import { Badge } from "@/components/badge";
import { formatDate } from "@/components/overdue/filters/overdue-filter-state";
import { formatTime } from "@/components/rooms/schema/schedule-form.schema";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/table";

export function OverdueTable({ items }: { items: OverdueItem[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Date</TableHead>
          <TableHead>Room</TableHead>
          <TableHead>Scheduled window</TableHead>
          <TableHead>Assigned staff</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={`${item.date}-${item.schedule.id}`}>
            <TableCell className="tabular-nums">{formatDate(item.date)}</TableCell>
            <TableCell>
              <span className="font-semibold text-navy">{item.room.name}</span>
              <span className="block text-xs text-muted-foreground">Floor {item.room.floor}</span>
            </TableCell>
            <TableCell className="tabular-nums">
              {formatTime(item.schedule.start_time)}–{formatTime(item.schedule.end_time)}
            </TableCell>
            <TableCell>
              {item.staff?.name ?? <span className="text-muted-foreground">Unassigned</span>}
            </TableCell>
            <TableCell>
              <Badge tone="error" dot>
                Overdue
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
