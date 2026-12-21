import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
  inputClassName?: string;
  trailing?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helper, className, inputClassName, trailing, id, disabled, ...props }, ref) => {
    const generatedId = React.useId();
    const fieldId = id ?? generatedId;
    const descriptionId = `${fieldId}-description`;

    return (
      <div className={cn("flex flex-col gap-1.5", className)}>
        {label ? (
          <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
            {label}
          </label>
        ) : null}
        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || helper ? descriptionId : undefined}
            className={cn(
              "h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-foreground shadow-sm transition-colors",
              "placeholder:text-muted-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-brand",
              "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70",
              error ? "border-destructive" : "border-input",
              trailing && "pr-11",
              inputClassName,
            )}
            {...props}
          />
          {trailing ? (
            <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>
          ) : null}
        </div>
        {error ? (
          <p id={descriptionId} className="text-xs text-destructive">
            {error}
          </p>
        ) : helper ? (
          <p id={descriptionId} className="text-xs text-muted-foreground">
            {helper}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";
