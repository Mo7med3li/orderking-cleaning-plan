import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowUpRight, ClipboardCheck, Users } from "lucide-react";
import type { Overview } from "@/apis/overview.api";
import { Card } from "@/components/card";
import { cn } from "@/lib/utils";

type TileProps = {
  label: string;
  value: number;
  detail: string;
  icon: ReactNode;
  iconClassName: string;
  accentClassName: string;
};

function TileBody({ label, value, detail, icon, iconClassName, accentClassName, link }: TileProps & { link?: boolean }) {
  return (
    <>
      <span className={cn("absolute inset-x-0 top-0 h-1", accentClassName)} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-11 items-center justify-center rounded-xl", iconClassName)} aria-hidden>
          {icon}
        </span>
        {link ? <ArrowUpRight className="size-5 text-muted-foreground" aria-hidden /> : null}
      </div>
      <p className="mt-5 text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-4xl font-bold tracking-tight text-navy tabular-nums">{value}</p>
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </>
  );
}

/** The three overview KPI cards: cleanings today, overdue or missed rooms, and staff on duty. */
export function OverviewTiles({ overview }: { overview: Overview }) {
  const cardClass = "relative block overflow-hidden p-5";

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card className={cn(cardClass, "bg-navy text-white")}>
        <span className="absolute inset-x-0 top-0 h-1 bg-blue-400" aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/10 text-blue-200" aria-hidden>
            <ClipboardCheck className="size-5" />
          </span>
        </div>
        <p className="mt-5 text-sm font-medium text-navy-muted">Cleanings today</p>
        <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">{overview.cleaningsToday}</p>
        <p className="mt-2 text-xs text-navy-muted">Scans recorded today</p>
      </Card>

      <Link
        to="/overdue"
        aria-label={`Overdue or missed rooms: ${overview.overdueRooms}. Open the overdue view.`}
        className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Card className={cn(cardClass, "h-full transition-shadow hover:shadow-lg")}>
          <TileBody
            label="Overdue or missed rooms"
            value={overview.overdueRooms}
            detail="Open the overdue view"
            icon={<AlertTriangle className="size-5" />}
            iconClassName={overview.overdueRooms > 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}
            accentClassName={overview.overdueRooms > 0 ? "bg-red-500" : "bg-emerald-500"}
            link
          />
        </Card>
      </Link>

      <Card className={cardClass}>
        <TileBody
          label="Staff on duty"
          value={overview.staffOnDuty}
          detail="Staff assigned to rooms scheduled today"
          icon={<Users className="size-5" />}
          iconClassName="bg-brand-soft text-brand"
          accentClassName="bg-brand"
        />
      </Card>
    </div>
  );
}
