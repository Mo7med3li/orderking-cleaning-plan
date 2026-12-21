import { LayoutDashboard } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export function DashboardPage() {
  return (
    <section>
      <PageHeader
        eyebrow="Overview"
        title="Cleaning overview"
        description="See today’s cleanings, overdue rooms, and staff on duty."
      />
      <EmptyState
        icon={<LayoutDashboard className="size-6" />}
        title="Overview cards are coming next"
        description="KPI cards for cleanings today, overdue or missed rooms, and staff on duty land in the dashboard overview step."
      />
    </section>
  );
}
