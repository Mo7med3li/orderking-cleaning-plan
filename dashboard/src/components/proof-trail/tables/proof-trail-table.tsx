import { Eye } from "lucide-react";
import type { ProofTrailItem } from "@/apis/scans.api";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { checklistItems, checklistSummary, checklistTone, formatDateTime } from "@/components/proof-trail/checklist";
import { ScanPhoto } from "@/components/proof-trail/scan-photo";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/table";

export function ProofTrailTable({
  items,
  onDetails,
  reloadKey,
}: {
  items: ProofTrailItem[];
  onDetails: (item: ProofTrailItem) => void;
  reloadKey?: number;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Scanned</TableHead>
          <TableHead>Room</TableHead>
          <TableHead>Staff</TableHead>
          <TableHead>Checklist</TableHead>
          <TableHead>Photo</TableHead>
          <TableHead>Note</TableHead>
          <TableHead className="text-right">Details</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const roomName = item.room?.name ?? "Unknown room";
          const checklist = checklistItems(item.checklist);
          return (
            <TableRow key={item.id}>
              <TableCell className="tabular-nums">{formatDateTime(item.scanned_at)}</TableCell>
              <TableCell>
                <span className="font-semibold text-navy">{roomName}</span>
                {item.room ? <span className="block text-xs text-muted-foreground">Floor {item.room.floor}</span> : null}
              </TableCell>
              <TableCell>{item.staff?.name ?? "Unknown staff"}</TableCell>
              <TableCell>
                <Badge tone={checklistTone(checklist)}>{checklistSummary(checklist)}</Badge>
              </TableCell>
              <TableCell>
                <ScanPhoto
                  photoPath={item.photo_path}
                  photoUrl={item.photo_url}
                  alt={`Photo for ${roomName}`}
                  reloadKey={reloadKey}
                />
              </TableCell>
              <TableCell className="max-w-[220px] truncate" title={item.note ?? undefined}>
                {item.note?.trim() ? item.note : <span className="text-muted-foreground">No note</span>}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`View details for ${roomName} scanned ${formatDateTime(item.scanned_at)}`}
                  onClick={() => onDetails(item)}
                >
                  <Eye className="size-3.5" aria-hidden />
                  View
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
