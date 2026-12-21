import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import axios from "axios";
import { ShieldCheck, Sparkles } from "lucide-react";
import { loginApi, meApi } from "@/apis/auth.api";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { LoginForm } from "@/components/login/forms/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import type { LoginFormValues } from "@/components/login/schema/login-form.schema";
import { getAuthToken, isAdmin, setAuthToken } from "@/lib/auth";

const UNREACHABLE = "Could not reach the server. Check that the API is running.";

function errorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.startsWith("Could not save your session")) {
    return error.message;
  }
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (!error.response || status === 502 || status === 503 || status === 504) {
      return UNREACHABLE;
    }
    if (status === 401) {
      return "Invalid email or password";
    }
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return "Could not sign in. Try again.";
}

function clearSavedToken() {
  try {
    setAuthToken(null);
  } catch (error) {
    console.warn("Could not clear the saved admin session.", error);
  }
}

export function LoginPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const [sessionPending, setSessionPending] = useState(false);
  const [checkingSession, setCheckingSession] = useState(false);

  async function confirmAdmin(): Promise<boolean> {
    const user = await meApi();
    if (!isAdmin(user)) {
      clearSavedToken();
      setSessionPending(false);
      setFormError("Admin access only.");
      return false;
    }
    setSessionPending(false);
    await navigate({ to: "/dashboard" });
    return true;
  }

  async function handleLogin(value: LoginFormValues) {
    let tokenSaved = false;
    try {
      const result = await loginApi(value);
      setAuthToken(result.accessToken);
      tokenSaved = true;
      await confirmAdmin();
    } catch (error) {
      const status = errorStatus(error);
      console.warn("Admin sign in failed.", { status: status ?? "network" });

      if (tokenSaved && (status === undefined || status >= 500) && getAuthToken()) {
        setSessionPending(true);
        setFormError(UNREACHABLE);
        return;
      }

      if (tokenSaved) {
        clearSavedToken();
        setFormError(status === 401 ? "Your session could not be confirmed. Sign in again." : loginErrorMessage(error));
        return;
      }

      setFormError(loginErrorMessage(error));
    }
  }

  async function retrySession() {
    setCheckingSession(true);
    setFormError(null);
    try {
      await confirmAdmin();
    } catch (error) {
      const status = errorStatus(error);
      console.warn("Could not confirm the admin session.", { status: status ?? "network" });
      if (status !== undefined && status >= 400 && status < 500) {
        clearSavedToken();
        setSessionPending(false);
        setFormError(status === 401 ? "Your session expired. Sign in again." : "Could not sign in. Try again.");
      } else {
        setSessionPending(true);
        setFormError(UNREACHABLE);
      }
    } finally {
      setCheckingSession(false);
    }
  }

  return (
    <main className="login-pattern flex min-h-screen items-center justify-center px-4 py-10">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-md border-white/20 p-8 shadow-2xl shadow-black/30">
        <div className="flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-blue-900/20">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-brand">OrderKing</p>
          <h1 className="mt-1 text-2xl font-bold text-navy">Cleaning Plan Admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in with your admin account to manage cleaning operations.
          </p>
        </div>

        <LoginForm
          formError={sessionPending ? null : formError}
          onClearError={() => setFormError(null)}
          onSubmit={handleLogin}
        />

        {sessionPending ? (
          <div className="mt-4 flex flex-col gap-3">
            <Alert tone="warning" title="Session not confirmed">
              {formError ?? UNREACHABLE} Your sign-in is still saved.
            </Alert>
            <Button variant="outline" className="w-full" loading={checkingSession} onClick={() => void retrySession()}>
              {checkingSession ? "Checking…" : "Retry"}
            </Button>
          </div>
        ) : null}

        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-brand" aria-hidden />
          Admin access only
        </p>
      </Card>
    </main>
  );
}