import { useState } from "react";
import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import type { ExportFormat } from "@/apis/reports.api";
import type { Room } from "@/apis/rooms.api";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { Input } from "@/components/input";
import { dateOrderError, type DateRange } from "@/components/overdue/filters/overdue-filter-state";
import { Select } from "@/components/select";
import { useProofExport } from "@/hooks/use-proof-export";

export function ProofExportPanel({
  rooms,
  roomsError,
  onRetryRooms,
}: {
  rooms: Room[];
  roomsError: boolean;
  onRetryRooms: () => void;
}) {
  const [roomId, setRoomId] = useState("");
  const [range, setRange] = useState<DateRange>({ from: "", to: "" });
  const [lastFormat, setLastFormat] = useState<ExportFormat | null>(null);
  const exportMutation = useProofExport();
  const rangeError = dateOrderError(range);
  const downloading = exportMutation.isPending;

  function download(format: ExportFormat) {
    if (rangeError || downloading) return;
    setLastFormat(format);
    exportMutation.mutate({
      roomId: roomId || undefined,
      from: range.from || undefined,
      to: range.to || undefined,
      format,
    });
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4" aria-labelledby="proof-export-title">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <FileDown className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id="proof-export-title" className="text-base font-semibold text-navy">
            Export proof
          </h2>
          <p className="text-sm text-muted-foreground">
            Download recorded cleanings as PDF or CSV. Leave the room as all rooms, or choose one room.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Select
            label="Room"
            value={roomId}
            disabled={roomsError && rooms.length === 0}
            onChange={(event) => {
              setRoomId(event.target.value);
              exportMutation.reset();
            }}
            options={[
              { value: "", label: roomsError && rooms.length === 0 ? "Rooms unavailable" : "All rooms" },
              ...rooms.map((room) => ({
                value: room.id,
                label: `${room.name} · Floor ${room.floor}${room.is_active ? "" : " · Inactive"}`,
              })),
            ]}
          />
          {roomsError ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-destructive" role="alert">
              <span>Could not load rooms for export. You can still export all rooms.</span>
              <Button type="button" variant="outline" size="sm" onClick={onRetryRooms}>
                Retry
              </Button>
            </div>
          ) : null}
        </div>
        <Input
          label="Export from"
          type="date"
          value={range.from}
          error={rangeError}
          onChange={(event) => {
            setRange({ ...range, from: event.target.value });
            exportMutation.reset();
          }}
        />
        <Input
          label="Export to"
          type="date"
          value={range.to}
          onChange={(event) => {
            setRange({ ...range, to: event.target.value });
            exportMutation.reset();
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={Boolean(rangeError) || downloading}
          loading={downloading && lastFormat === "pdf"}
          onClick={() => download("pdf")}
        >
          {downloading && lastFormat === "pdf" ? null : <FileText className="size-4" aria-hidden />}
          {downloading && lastFormat === "pdf" ? "Preparing PDF…" : "Download PDF"}
        </Button>
        <Button
          variant="outline"
          disabled={Boolean(rangeError) || downloading}
          loading={downloading && lastFormat === "csv"}
          onClick={() => download("csv")}
        >
          {downloading && lastFormat === "csv" ? null : <FileSpreadsheet className="size-4" aria-hidden />}
          {downloading && lastFormat === "csv" ? "Preparing CSV…" : "Download CSV"}
        </Button>
      </div>

      {exportMutation.isSuccess && exportMutation.data ? (
        <Alert tone="success" title={`${lastFormat?.toUpperCase() ?? "Export"} downloaded`}>
          Saved {exportMutation.data.fileName}.
        </Alert>
      ) : null}

      {exportMutation.isError && lastFormat ? (
        <Alert tone="error" title={`Could not download the ${lastFormat.toUpperCase()} export`}>
          <p>
            {exportMutation.error instanceof Error && exportMutation.error.message
              ? exportMutation.error.message.replace(
                  `Could not download the ${lastFormat.toUpperCase()} export. `,
                  "",
                )
              : "Try the download again."}
          </p>
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => download(lastFormat)}>
              Try again
            </Button>
          </div>
        </Alert>
      ) : null}
    </section>
  );
}
