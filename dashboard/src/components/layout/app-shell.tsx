import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarDays,
  ClipboardCheck,
  DoorOpen,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/rooms", label: "Rooms", icon: DoorOpen },
  { to: "/proof-trail", label: "Proof trail", icon: ClipboardCheck },
  { to: "/overdue", label: "Overdue", icon: AlertTriangle },
] as const;

function currentLabel(pathname: string): string {
  return links.find((link) => pathname === link.to || pathname.startsWith(`${link.to}/`))?.label ?? "Overview";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const pageLabel = currentLabel(pathname);
  const [today] = useState(() => new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }));

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 flex h-screen w-[4.75rem] shrink-0 flex-col bg-navy text-white md:w-64">
        <div className="flex items-center gap-3 px-3 py-6 md:px-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand shadow-lg shadow-blue-950/40">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div className="hidden min-w-0 md:block">
            <p className="text-base font-bold leading-tight">OrderKing</p>
            <p className="text-xs text-navy-muted">Cleaning Plan</p>
          </div>
        </div>

        <p className="hidden px-5 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-navy-muted md:block">
          Workspace
        </p>

        <nav className="flex flex-1 flex-col gap-1 px-2 md:px-3" aria-label="Main">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.to || pathname.startsWith(`${link.to}/`);
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-label={link.label}
                title={link.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-navy-muted transition-colors",
                  "hover:bg-white/5 hover:text-white",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
                  "md:justify-start",
                  active && "bg-navy-soft text-white",
                )}
              >
                {active ? (
                  <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-blue-400" aria-hidden />
                ) : null}
                <Icon className={cn("size-5 shrink-0", active && "text-blue-300")} aria-hidden />
                <span className="hidden md:inline">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="m-2 rounded-xl border border-white/10 bg-white/5 p-3 md:m-4">
          <div className="flex items-center justify-center gap-2 md:justify-start">
            <ShieldCheck className="size-4 shrink-0 text-blue-300" aria-hidden />
            <div className="hidden md:block">
              <p className="text-sm font-semibold">Admin workspace</p>
              <p className="text-xs text-navy-muted">Cleaning operations</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-border bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
            <ol className="flex items-center gap-2">
              <li className="text-muted-foreground">Cleaning Plan</li>
              <li className="text-slate-300" aria-hidden>
                /
              </li>
              <li className="truncate font-semibold text-navy" aria-current="page">
                {pageLabel}
              </li>
            </ol>
          </nav>
          <div className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-navy-soft sm:flex">
            <CalendarDays className="size-4 text-brand" aria-hidden />
            <span>{today}</span>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
