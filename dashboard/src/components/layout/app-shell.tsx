import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

const links = [
  { to: "/dashboard", label: "Overview" },
  { to: "/rooms", label: "Rooms" },
  { to: "/proof-trail", label: "Proof trail" },
  { to: "/overdue", label: "Overdue" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="w-60 shrink-0 border-r border-slate-200 bg-white p-4">
        <p className="px-3 text-lg font-semibold text-slate-900">Cleaning Plan</p>
        <nav className="mt-6 flex flex-col gap-1">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              activeProps={{ className: "rounded-md bg-slate-900 px-3 py-2 text-sm text-white" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
