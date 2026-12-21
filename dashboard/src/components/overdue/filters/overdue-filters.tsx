import { X } from "lucide-react";
import { Button } from "@/components/button";
import { Input } from "@/components/input";
import {
  emptyDateRange,
  overdueRangeError,
  type DateRange,
} from "@/components/overdue/filters/overdue-filter-state";

export function OverdueFilters({
  range,
  onChange,
}: {
  range: DateRange;
  onChange: (range: DateRange) => void;
}) {
  const error = overdueRangeError(range);
  const active = Boolean(range.from || range.to);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,240px)_minmax(180px,240px)_auto] xl:items-start">
        <Input
          label="Overdue from"
          type="date"
          value={range.from}
          error={error}
          onChange={(event) => onChange({ ...range, from: event.target.value })}
        />
        <Input
          label="Overdue to"
          type="date"
          value={range.to}
          helper="Leave both dates empty to see today. A range can include at most 31 days."
          onChange={(event) => onChange({ ...range, to: event.target.value })}
        />
        <Button
          variant="outline"
          className="h-11 xl:mt-[1.625rem]"
          disabled={!active}
          onClick={() => onChange(emptyDateRange)}
        >
          <X className="size-4" aria-hidden />
          Clear
        </Button>
      </div>
    </div>
  );
}
