import { useForm } from "@tanstack/react-form";
import { Alert } from "@/components/alert";
import { fieldError } from "@/components/form-field-error";
import { Input } from "@/components/input";
import { roomFormSchema, type RoomFormValues } from "@/components/rooms/schema/room-form.schema";

export function RoomForm({
  formId,
  initialValues,
  showActive,
  formError,
  onSubmit,
}: {
  formId: string;
  initialValues: RoomFormValues;
  showActive: boolean;
  formError: string | null;
  onSubmit: (values: RoomFormValues) => Promise<void>;
}) {
  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: roomFormSchema,
      onSubmit: roomFormSchema,
    },
    onSubmit: async ({ value }) => {
      await onSubmit({ ...value, name: value.name.trim() });
    },
  });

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
        <Alert tone="error" title="Could not save the room">
          {formError}
        </Alert>
      ) : null}

      <form.Subscribe selector={(state) => ({ isSubmitting: state.isSubmitting, submitted: state.submissionAttempts > 0 })}>
        {({ isSubmitting, submitted }) => (
          <>
            <form.Field name="name">
              {(field) => (
                <Input
                  label="Room name"
                  placeholder="Kitchen"
                  autoFocus
                  disabled={isSubmitting}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  error={fieldError(field.state.meta, submitted)}
                />
              )}
            </form.Field>
            <form.Field name="floor">
              {(field) => (
                <Input
                  label="Floor"
                  inputMode="numeric"
                  placeholder="1"
                  disabled={isSubmitting}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  error={fieldError(field.state.meta, submitted)}
                />
              )}
            </form.Field>
            {showActive ? (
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
                    Room is active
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
