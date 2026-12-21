import { useForm } from "@tanstack/react-form";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { Input } from "@/components/input";
import {
  loginFormSchema,
  type LoginFormValues,
} from "@/components/login/schema/login-form.schema";
import { PasswordInput } from "@/components/password-input";

function fieldError(meta: { isTouched: boolean; errors: unknown[] }, submitted: boolean): string | undefined {
  if (!meta.isTouched && !submitted) return undefined;
  const [first] = meta.errors;
  if (!first) return undefined;
  if (typeof first === "string") return first;
  return (first as { message?: string }).message ?? "Invalid value";
}

/** Owns login field state and validation. The page supplies the sign-in request and its error. */
export function LoginForm({
  formError,
  onClearError,
  onSubmit,
}: {
  formError: string | null;
  onClearError: () => void;
  onSubmit: (values: LoginFormValues) => Promise<void>;
}) {
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: {
      onChange: loginFormSchema,
      onSubmit: loginFormSchema,
    },
    onSubmit: async ({ value }) => {
      onClearError();
      await onSubmit({ email: value.email.trim(), password: value.password });
    },
  });

  return (
    <form
      className="mt-6 flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {formError ? (
        <Alert tone="error" title="Sign in failed">
          {formError}
        </Alert>
      ) : null}

      <form.Subscribe selector={(state) => ({ isSubmitting: state.isSubmitting, submitted: state.submissionAttempts > 0 })}>
        {({ isSubmitting, submitted }) => (
          <>
            <form.Field name="email">
              {(field) => (
                <Input
                  label="Email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  disabled={isSubmitting}
                  placeholder="admin@orderking.local"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    onClearError();
                    field.handleChange(event.target.value);
                  }}
                  error={fieldError(field.state.meta, submitted)}
                />
              )}
            </form.Field>

            <form.Field name="password">
              {(field) => (
                <PasswordInput
                  label="Password"
                  disabled={isSubmitting}
                  placeholder="Enter your password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    onClearError();
                    field.handleChange(event.target.value);
                  }}
                  error={fieldError(field.state.meta, submitted)}
                />
              )}
            </form.Field>

            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
          </>
        )}
      </form.Subscribe>
    </form>
  );
}
