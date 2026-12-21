import type { ChecklistEntry } from "@/apis/scans.api";
import type { BadgeTone } from "@/components/badge";

export type ChecklistItem = {
  label: string;
  done: boolean | null;
};

export function checklistItems(value: ChecklistEntry[] | null | undefined): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): ChecklistItem[] => {
    if (typeof entry === "string") {
      const label = entry.trim();
      return label ? [{ label, done: null }] : [];
    }
    if (entry && typeof entry === "object" && typeof entry.item === "string") {
      return [{ label: entry.item, done: typeof entry.done === "boolean" ? entry.done : null }];
    }
    return [];
  });
}

export function checklistSummary(items: ChecklistItem[]): string {
  if (items.length === 0) return "No checklist";
  if (items.every((item) => item.done === null)) return `${items.length} ${items.length === 1 ? "item" : "items"}`;
  return `${items.filter((item) => item.done).length} of ${items.length} done`;
}

/** Chooses the tag color for checklist progress in the table and the details dialog. */
export function checklistTone(items: ChecklistItem[]): BadgeTone {
  if (items.length === 0 || items.every((item) => item.done === null)) return "neutral";

  const done = items.filter((item) => item.done === true).length;
  if (done === items.length) return "success";
  if (done === 0) return "error";
  return "warning";
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Offline scans can reach the server well after they were recorded. */
export function receivedLater(scannedAt: string, receivedAt: string): boolean {
  const scanned = new Date(scannedAt).getTime();
  const received = new Date(receivedAt).getTime();
  if (Number.isNaN(scanned) || Number.isNaN(received)) return false;
  return received - scanned >= 60_000;
}
