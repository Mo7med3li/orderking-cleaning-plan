import { X } from "lucide-react";
import type { Room } from "@/apis/rooms.api";
import type { StaffMember } from "@/apis/staff.api";
import { Button } from "@/components/button";
import { Input } from "@/components/input";
import {
  dateRangeError,
  emptyProofTrailFilters,
  hasProofTrailFilters,
  type ProofTrailFilters,
} from "@/components/proof-trail/filters/proof-trail-filter-state";
import { Select } from "@/components/select";

function FilterLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-destructive" role="alert">
      <span>{message}</span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

export function ProofTrailFiltersBar({
  filters,
  rooms,
  staff,
  roomsError,
  staffError,
  onRetryRooms,
  onRetryStaff,
  onChange,
}: {
  filters: ProofTrailFilters;
  rooms: Room[];
  staff: StaffMember[];
  roomsError: boolean;
  staffError: boolean;
  onRetryRooms: () => void;
  onRetryStaff: () => void;
  onChange: (filters: ProofTrailFilters) => void;
}) {
  const rangeError = dateRangeError(filters);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(150px,1fr))_auto] xl:items-start">
        <div className="flex flex-col gap-1.5">
          <Select
            label="Room"
            value={filters.roomId}
            disabled={roomsError && rooms.length === 0}
            onChange={(event) => onChange({ ...filters, roomId: event.target.value })}
            options={[
              { value: "", label: roomsError && rooms.length === 0 ? "Rooms unavailable" : "All rooms" },
              ...rooms.map((room) => ({
                value: room.id,
                label: `${room.name} · Floor ${room.floor}${room.is_active ? "" : " · Inactive"}`,
              })),
            ]}
          />
          {roomsError ? <FilterLoadError message="Could not load rooms for this filter." onRetry={onRetryRooms} /> : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <Select
            label="Staff"
            value={filters.staffId}
            disabled={staffError && staff.length === 0}
            onChange={(event) => onChange({ ...filters, staffId: event.target.value })}
            options={[
              { value: "", label: staffError && staff.length === 0 ? "Staff unavailable" : "All staff" },
              ...staff.map((member) => ({ value: member.id, label: member.name })),
            ]}
          />
          {staffError ? <FilterLoadError message="Could not load staff for this filter." onRetry={onRetryStaff} /> : null}
        </div>
        <Input
          label="From"
          type="date"
          value={filters.from}
          max={filters.to || undefined}
          error={rangeError}
          onChange={(event) => onChange({ ...filters, from: event.target.value })}
        />
        <Input
          label="To"
          type="date"
          value={filters.to}
          min={filters.from || undefined}
          onChange={(event) => onChange({ ...filters, to: event.target.value })}
        />
        <Button
          variant="outline"
          className="h-11 xl:mt-[1.625rem]"
          disabled={!hasProofTrailFilters(filters)}
          onClick={() => onChange(emptyProofTrailFilters)}
        >
          <X className="size-4" aria-hidden />
          Clear
        </Button>
      </div>
    </div>
  );
}
