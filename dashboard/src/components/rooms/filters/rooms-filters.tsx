import { Search, X } from "lucide-react";
import { Button } from "@/components/button";
import { Input } from "@/components/input";
import {
  emptyRoomFilters,
  hasRoomFilters,
  type RoomFilters,
} from "@/components/rooms/filters/room-filter-state";
import { Select } from "@/components/select";

export function RoomsFilters({
  filters,
  floors,
  onChange,
}: {
  filters: RoomFilters;
  floors: number[];
  onChange: (filters: RoomFilters) => void;
}) {
  return (
    <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.6fr)_repeat(3,minmax(140px,1fr))_auto] xl:items-end">
      <Input
        label="Search"
        type="search"
        placeholder="Search by room name"
        value={filters.search}
        onChange={(event) => onChange({ ...filters, search: event.target.value })}
        trailing={<Search className="mr-2 size-4 text-muted-foreground" aria-hidden />}
      />
      <Select
        label="Floor"
        value={filters.floor}
        onChange={(event) => onChange({ ...filters, floor: event.target.value })}
        options={[
          { value: "all", label: "All floors" },
          ...floors.map((floor) => ({ value: String(floor), label: `Floor ${floor}` })),
        ]}
      />
      <Select
        label="Status today"
        value={filters.status}
        onChange={(event) => onChange({ ...filters, status: event.target.value as RoomFilters["status"] })}
        options={[
          { value: "all", label: "All statuses" },
          { value: "due", label: "Due" },
          { value: "done", label: "Done" },
          { value: "overdue", label: "Overdue" },
        ]}
      />
      <Select
        label="Room state"
        value={filters.active}
        onChange={(event) => onChange({ ...filters, active: event.target.value as RoomFilters["active"] })}
        options={[
          { value: "all", label: "Active and inactive" },
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" },
        ]}
      />
      <Button
        variant="outline"
        className="h-11"
        disabled={!hasRoomFilters(filters)}
        onClick={() => onChange(emptyRoomFilters)}
      >
        <X className="size-4" aria-hidden />
        Clear
      </Button>
    </div>
  );
}
