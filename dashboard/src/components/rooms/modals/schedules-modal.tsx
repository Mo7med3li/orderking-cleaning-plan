import { useState } from "react";
import { CalendarClock, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Room, Schedule } from "@/apis/rooms.api";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Modal } from "@/components/modal";
import { ScheduleForm } from "@/components/rooms/forms/schedule-form";
import {
  formatDays,
  formatTime,
  type ScheduleFormValues,
} from "@/components/rooms/schema/schedule-form.schema";
import { useCreateSchedule, useUpdateSchedule } from "@/hooks/use-schedules";
import { useStaff } from "@/hooks/use-staff";
import { apiErrorMessage } from "@/lib/api-error";

const FORM_ID = "schedule-form";

export function SchedulesModal({
  open,
  onOpenChange,
  room,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: Room | null;
}) {
  const staffQuery = useStaff();
  const createSchedule = useCreateSchedule();
  const updateSchedule = useUpdateSchedule();
  const [editing, setEditing] = useState<Schedule | null | "new">(null);
  const [formError, setFormError] = useState<string | null>(null);
  const busy = createSchedule.isPending || updateSchedule.isPending;

  const staffNames = new Map((staffQuery.data ?? []).map((member) => [member.id, member.name]));

  function close(next: boolean) {
    if (!next) {
      setEditing(null);
      setFormError(null);
    }
    onOpenChange(next);
  }

  async function handleSubmit(values: ScheduleFormValues) {
    if (!room) return;
    setFormError(null);
    const payload = {
      staff_id: values.staff_id || null,
      start_time: values.start_time,
      end_time: values.end_time,
      days_of_week: values.every_day ? null : [...values.days_of_week].sort((a, b) => a - b),
    };
    try {
      if (editing && editing !== "new") {
        await updateSchedule.mutateAsync({
          id: editing.id,
          payload: { ...payload, is_active: values.is_active },
        });
        toast.success("Schedule saved.");
      } else {
        await createSchedule.mutateAsync({ roomId: room.id, payload });
        toast.success("Schedule added.");
      }
      setEditing(null);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  }

  const schedules = room?.schedules ?? [];
  const editingSchedule = editing && editing !== "new" ? editing : null;

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={editing ? (editing === "new" ? "Add schedule" : "Edit schedule") : `Schedules for ${room?.name ?? "room"}`}
      description={
        editing
          ? `Cleaning window for ${room?.name ?? "this room"}.`
          : "Set cleaning times, weekdays, and the staff member assigned to each schedule."
      }
      size="md"
      busy={busy}
      footer={
        editing ? (
          <>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setFormError(null);
              }}
            >
              Back
            </Button>
            <Button type="submit" form={FORM_ID} loading={busy}>
              {editing === "new" ? "Add schedule" : "Save schedule"}
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={() => close(false)}>
              Close
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus className="size-4" aria-hidden />
              Add schedule
            </Button>
          </>
        )
      }
    >
      {editing ? (
        <ScheduleForm
          key={editing === "new" ? "new" : editing.id}
          formId={FORM_ID}
          schedule={editingSchedule}
          staff={staffQuery.data ?? []}
          staffLoading={staffQuery.isPending}
          staffError={staffQuery.isError}
          onRetryStaff={() => {
            void staffQuery.refetch();
          }}
          formError={formError}
          onSubmit={handleSubmit}
        />
      ) : schedules.length === 0 ? (
        <EmptyState
          className="min-h-[180px]"
          icon={<CalendarClock className="size-6" />}
          title="No schedules yet"
          description="Add a schedule to set when this room should be cleaned and who is assigned."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {schedules.map((schedule) => (
            <li
              key={schedule.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold text-navy tabular-nums">
                  {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {formatDays(schedule.days_of_week)} ·{" "}
                  {schedule.staff_id ? staffNames.get(schedule.staff_id) ?? "Assigned staff" : "Unassigned"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={schedule.is_active ? "success" : "error"} dot>
                  {schedule.is_active ? "Active" : "Inactive"}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Edit schedule ${formatTime(schedule.start_time)} to ${formatTime(schedule.end_time)}`}
                  onClick={() => {
                    setFormError(null);
                    setEditing(schedule);
                  }}
                >
                  <Pencil className="size-3.5" aria-hidden />
                  Edit
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
