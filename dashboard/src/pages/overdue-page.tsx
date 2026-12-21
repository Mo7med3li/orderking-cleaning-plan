import { AlertTriangle } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export function OverduePage() {
  return (
    <section>
      <PageHeader
        eyebrow="Attention"
        title="Overdue"
        description="Find missed cleanings and export proof for a room."
      />
      <EmptyState
        icon={<AlertTriangle className="size-6" />}
        title="Overdue rooms and exports are coming soon"
        description="The overdue list and PDF and CSV exports land in the export step."
      />
    </section>
  );
}
