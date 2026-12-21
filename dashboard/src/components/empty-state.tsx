import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#c5d2e3] bg-white/70 px-6 py-12 text-center",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand shadow-sm"
      >
        {icon ?? <Inbox className="size-6" />}
      </span>
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      {description ? <p className="max-w-md text-sm leading-6 text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
