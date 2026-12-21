import {
  CalendarClock,
  Check,
  Circle,
  ClipboardCheck,
  DoorOpen,
  Image as ImageIcon,
  Minus,
  Server,
  StickyNote,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { ProofTrailItem } from "@/apis/scans.api";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Modal } from "@/components/modal";
import {
  checklistItems,
  checklistSummary,
  checklistTone,
  formatDateTime,
  receivedLater,
} from "@/components/proof-trail/checklist";
import { ScanPhoto } from "@/components/proof-trail/scan-photo";
import { cn } from "@/lib/utils";

const detailTone = {
  blue: {
    card: "border-blue-200 bg-blue-50",
    icon: "bg-blue-600 text-white",
    label: "text-blue-700",
  },
  violet: {
    card: "border-violet-200 bg-violet-50",
    icon: "bg-violet-600 text-white",
    label: "text-violet-700",
  },
  navy: {
    card: "border-sky-200 bg-sky-50",
    icon: "bg-navy text-white",
    label: "text-sky-800",
  },
  teal: {
    card: "border-teal-200 bg-teal-50",
    icon: "bg-teal-600 text-white",
    label: "text-teal-700",
  },
  amber: {
    card: "border-amber-200 bg-amber-50",
    icon: "bg-amber-500 text-white",
    label: "text-amber-800",
  },
} as const;

function Detail({
  label,
  icon: Icon,
  tone,
  children,
}: {
  label: string;
  icon: LucideIcon;
  tone: keyof typeof detailTone;
  children: React.ReactNode;
}) {
  const colors = detailTone[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-3", colors.card)}>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", colors.icon)}>
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className={cn("text-xs font-semibold uppercase tracking-wide", colors.label)}>{label}</dt>
        <dd className="mt-0.5 text-sm font-medium text-navy">{children}</dd>
      </div>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  iconClass,
  children,
}: {
  icon: LucideIcon;
  iconClass: string;
  children: React.ReactNode;
}) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold text-navy">
      <span className={cn("flex size-7 items-center justify-center rounded-lg", iconClass)}>
        <Icon className="size-4" aria-hidden />
      </span>
      {children}
    </h3>
  );
}

export function ScanDetailsModal({
  scan,
  onOpenChange,
  onReload,
  reloadKey,
}: {
  scan: ProofTrailItem | null;
  onOpenChange: (open: boolean) => void;
  onReload: () => void;
  reloadKey?: number;
}) {
  const checklist = checklistItems(scan?.checklist);
  const roomName = scan?.room?.name ?? "Unknown room";
  const late = scan ? receivedLater(scan.scanned_at, scan.received_at) : false;

  return (
    <Modal
      open={scan !== null}
      onOpenChange={onOpenChange}
      title={scan ? `Scan details · ${roomName}` : "Scan details"}
      description="Recorded cleaning details, checklist, note, and photo."
      size="md"
      footer={
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      }
    >
      {scan ? (
        <div className="flex flex-col gap-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Detail label="Room" icon={DoorOpen} tone="blue">
              <span className="flex flex-wrap items-center gap-2">
                {roomName}
                {scan.room ? <Badge tone="brand">Floor {scan.room.floor}</Badge> : null}
              </span>
            </Detail>
            <Detail label="Staff" icon={UserRound} tone="violet">
              {scan.staff?.name ?? "Unknown staff"}
            </Detail>
            <Detail label="Scanned" icon={CalendarClock} tone="navy">
              {formatDateTime(scan.scanned_at)}
            </Detail>
            <Detail label="Received by server" icon={Server} tone={late ? "amber" : "teal"}>
              {formatDateTime(scan.received_at)}
              {late ? (
                <span className="mt-2 block">
                  <Badge tone="warning">Received later</Badge>
                  <span className="mt-1 block text-xs font-normal text-amber-800">
                    This can happen when a scan was saved offline and synced afterwards.
                  </span>
                </span>
              ) : null}
            </Detail>
          </dl>

          <section className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <SectionTitle icon={ClipboardCheck} iconClass="bg-emerald-600 text-white">
                Checklist
              </SectionTitle>
              {checklist.length > 0 ? <Badge tone={checklistTone(checklist)}>{checklistSummary(checklist)}</Badge> : null}
            </div>
            {checklist.length === 0 ? (
              <p className="text-sm text-muted-foreground">No checklist was recorded.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {checklist.map((item, index) => (
                  <li
                    key={`${item.label}-${index}`}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm",
                      item.done === true && "border-emerald-200",
                      item.done === false && "border-red-200 bg-red-50/60",
                      item.done === null && "border-slate-200",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full",
                        item.done === true && "bg-emerald-100 text-emerald-700",
                        item.done === false && "bg-red-100 text-red-600",
                        item.done === null && "bg-slate-100 text-slate-500",
                      )}
                    >
                      {item.done === true ? (
                        <Check className="size-3.5" aria-label="Done" />
                      ) : item.done === false ? (
                        <Circle className="size-3.5" aria-label="Not done" />
                      ) : (
                        <Minus className="size-3.5" aria-label="Recorded" />
                      )}
                    </span>
                    <span className={cn("font-medium", item.done === false ? "text-slate-600" : "text-navy")}>
                      {item.label}
                    </span>
                    <span className="ml-auto">
                      {item.done === true ? (
                        <Badge tone="success">Done</Badge>
                      ) : item.done === false ? (
                        <Badge tone="error">Not done</Badge>
                      ) : (
                        <Badge tone="neutral">Recorded</Badge>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <SectionTitle icon={StickyNote} iconClass="bg-amber-500 text-white">
              Note
            </SectionTitle>
            <p className="mt-2 whitespace-pre-wrap text-sm text-navy">
              {scan.note?.trim() ? scan.note : <span className="text-amber-800/70">No note was recorded.</span>}
            </p>
          </section>

          <section className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
            <div className="mb-3">
              <SectionTitle icon={ImageIcon} iconClass="bg-indigo-600 text-white">
                Photo
              </SectionTitle>
            </div>
            {scan.photo_path ? null : <Badge tone="neutral">No photo attached</Badge>}
            {scan.photo_path ? (
              <ScanPhoto
                photoPath={scan.photo_path}
                photoUrl={scan.photo_url}
                alt={`Photo for ${roomName}`}
                size="large"
                onReload={onReload}
                reloadKey={reloadKey}
              />
            ) : null}
          </section>
        </div>
      ) : null}
    </Modal>
  );
}
