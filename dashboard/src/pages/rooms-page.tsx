import { DoorOpen } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export function RoomsPage() {
  return (
    <section>
      <PageHeader
        eyebrow="Operations"
        title="Rooms"
        description="Manage rooms, cleaning schedules, staff assignments, and QR codes."
      />
      <EmptyState
        icon={<DoorOpen className="size-6" />}
        title="Room management is coming soon"
        description="Rooms, schedules, staff assignment, and QR codes land in the rooms step."
      />
    </section>
  );
}
