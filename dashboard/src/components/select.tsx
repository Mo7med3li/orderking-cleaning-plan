import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
};

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helper?: string;
  options: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helper, options, className, id, disabled, ...props }, ref) => {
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
          <select
            ref={ref}
            id={fieldId}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || helper ? descriptionId : undefined}
            className={cn(
              "h-11 w-full cursor-pointer appearance-none rounded-lg border bg-white px-3.5 pr-9 text-sm text-foreground shadow-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-brand",
              "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70",
              error ? "border-destructive" : "border-input",
            )}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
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
Select.displayName = "Select";
