import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/app-shell";
import { SessionUnavailable } from "@/components/session-unavailable";
import { loadSession } from "@/lib/auth";

export const Route = createFileRoute("/_app")({
  beforeLoad: async () => {
    const user = await loadSession();
    if (!user) {
      throw redirect({ to: "/login" });
    }
    return { user };
  },
  errorComponent: SessionUnavailable,
  component: AppLayout,
});
