import { createFileRoute, redirect } from "@tanstack/react-router";
import { SessionUnavailable } from "@/components/session-unavailable";
import { SessionUnavailableError, loadSession } from "@/lib/auth";
import { LoginPage } from "@/pages/login-page";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    try {
      const user = await loadSession();
      if (user) {
        throw redirect({ to: "/dashboard" });
      }
    } catch (error) {
      if (error instanceof SessionUnavailableError) {
        // Keep the saved token and let the login page stay available.
        console.warn("Login page could not check the saved session.");
        return;
      }
      throw error;
    }
  },
  errorComponent: SessionUnavailable,
  component: LoginPage,
});
