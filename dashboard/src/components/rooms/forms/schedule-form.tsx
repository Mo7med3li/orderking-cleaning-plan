import { useForm } from "@tanstack/react-form";
import type { StaffMember } from "@/apis/staff.api";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { fieldError } from "@/components/form-field-error";
import { Input } from "@/components/input";
import {
  scheduleDefaults,
  scheduleFormSchema,
  weekdays,
  type ScheduleFormValues,
} from "@/components/rooms/schema/schedule-form.schema";
import { Select } from "@/components/select";
import type { Schedule } from "@/apis/rooms.api";
import { cn } from "@/lib/utils";

export function ScheduleForm({
  formId,
  schedule,
  staff,
  staffLoading,
  staffError,
  onRetryStaff,
  formError,
  onSubmit,
}: {
  formId: string;
  schedule: Schedule | null;
  staff: StaffMember[];
  staffLoading: boolean;
  staffError: boolean;
  onRetryStaff: () => void;
  formError: string | null;
  onSubmit: (values: ScheduleFormValues) => Promise<void>;
}) {
  const form = useForm({
    defaultValues: scheduleDefaults(schedule),
    validators: {
      onChange: scheduleFormSchema,
      onSubmit: scheduleFormSchema,
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  const staffOptions = [
    { value: "", label: "Unassigned" },
    ...staff.map((member) => ({ value: member.id, label: member.name })),
  ];
  if (schedule?.staff_id && !staff.some((member) => member.id === schedule.staff_id)) {
    staffOptions.push({ value: schedule.staff_id, label: "Currently assigned staff" });
  }

  return (
    <form
      id={formId}
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {formError ? (
        <Alert tone="error" title="Could not save the schedule">
          {formError}
        </Alert>
      ) : null}

      <form.Subscribe selector={(state) => ({ isSubmitting: state.isSubmitting, submitted: state.submissionAttempts > 0 })}>
        {({ isSubmitting, submitted }) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <form.Field name="start_time">
                {(field) => (
                  <Input
                    label="Start time"
                    type="time"
                    disabled={isSubmitting}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    error={fieldError(field.state.meta, submitted)}
                  />
                )}
              </form.Field>
              <form.Field name="end_time">
                {(field) => (
                  <Input
                    label="End time"
                    type="time"
                    disabled={isSubmitting}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    error={fieldError(field.state.meta, submitted)}
                  />
                )}
              </form.Field>
            </div>

            <div>
              <form.Field name="staff_id">
                {(field) => (
                  <Select
                    label="Assigned staff"
                    disabled={isSubmitting || staffLoading || staffError}
                    options={staffLoading ? [{ value: "", label: "Loading staff…" }] : staffOptions}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>
              {staffError ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-destructive" role="alert">
                  <span>Could not load staff for the assignment list.</span>
                  <Button type="button" variant="outline" size="sm" onClick={onRetryStaff}>
                    Retry
                  </Button>
                </div>
              ) : null}
            </div>

            <form.Field name="every_day">
              {(field) => (
                <label className="flex items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    className="size-4 accent-[#1d4ed8]"
                    disabled={isSubmitting}
                    checked={field.state.value}
                    onChange={(event) => field.handleChange(event.target.checked)}
                  />
                  Every day
                </label>
              )}
            </form.Field>

            <form.Subscribe selector={(state) => state.values.every_day}>
              {(everyDay) =>
                everyDay ? null : (
                  <form.Field name="days_of_week">
                    {(field) => {
                      const error =
                        fieldError(field.state.meta, submitted) ??
                        (submitted && field.state.value.length === 0 ? "Choose at least one weekday" : undefined);
                      return (
                        <fieldset className="flex flex-col gap-2">
                          <legend className="mb-1 text-sm font-medium">Weekdays</legend>
                          <div className="flex flex-wrap gap-2">
                            {weekdays.map((day) => {
                              const selected = field.state.value.includes(day.value);
                              return (
                                <label
                                  key={day.value}
                                  className={cn(
                                    "cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                                    selected
                                      ? "border-brand bg-brand text-white"
                                      : "border-input bg-white text-navy-soft hover:bg-muted",
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    className="sr-only"
                                    aria-label={day.label}
                                    disabled={isSubmitting}
                                    checked={selected}
                                    onChange={(event) => {
                                      field.handleBlur();
                                      field.handleChange(
                                        event.target.checked
                                          ? [...field.state.value, day.value]
                                          : field.state.value.filter((value) => value !== day.value),
                                      );
                                    }}
                                  />
                                  {day.short}
                                </label>
                              );
                            })}
                          </div>
                          {error ? <p className="text-xs text-destructive">{error}</p> : null}
                        </fieldset>
                      );
                    }}
                  </form.Field>
                )
              }
            </form.Subscribe>

            {schedule ? (
              <form.Field name="is_active">
                {(field) => (
                  <label className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium">
                    <input
                      type="checkbox"
                      className="size-4 accent-[#1d4ed8]"
                      disabled={isSubmitting}
                      checked={field.state.value}
                      onChange={(event) => field.handleChange(event.target.checked)}
                    />
                    Schedule is active
                  </label>
                )}
              </form.Field>
            ) : null}
          </>
        )}
      </form.Subscribe>
    </form>
  );
}
