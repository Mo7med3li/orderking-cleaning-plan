import { ClipboardCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export function ProofTrailPage() {
  return (
    <section>
      <PageHeader
        eyebrow="Records"
        title="Proof trail"
        description="Review recorded cleanings and verify the audit trail."
      />
      <EmptyState
        icon={<ClipboardCheck className="size-6" />}
        title="Proof trail records are coming soon"
        description="Scan history, filters, and audit verification land in the proof trail step."
      />
    </section>
  );
}
