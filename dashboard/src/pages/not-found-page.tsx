import { Link } from "@tanstack/react-router";
import { Compass, Sparkles } from "lucide-react";

export function NotFoundPage() {
  return (
    <main className="login-pattern flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/20 bg-white p-8 text-center shadow-2xl shadow-black/30">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Compass className="size-7" aria-hidden />
        </span>
        <p className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
          <Sparkles className="size-3.5" aria-hidden />
          OrderKing Cleaning Plan
        </p>
        <h1 className="mt-2 text-3xl font-bold text-navy">Page not found</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          This address does not match a page in the admin dashboard.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Back to Overview
        </Link>
      </div>
    </main>
  );
}
