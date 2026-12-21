export type DateRange = {
  from: string;
  to: string;
};

export const emptyDateRange: DateRange = { from: "", to: "" };

export const MAX_OVERDUE_DAYS = 31;

export function dateOrderError(range: DateRange): string | undefined {
  if (range.from && range.to && range.from > range.to) {
    return "From date must be on or before to date";
  }
  return undefined;
}

function inclusiveDays(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}

export function overdueRangeError(range: DateRange): string | undefined {
  const orderError = dateOrderError(range);
  if (orderError) return orderError;
  if (range.from && range.to && inclusiveDays(range.from, range.to) > MAX_OVERDUE_DAYS) {
    return "Date range can include at most 31 days";
  }
  return undefined;
}

export function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
