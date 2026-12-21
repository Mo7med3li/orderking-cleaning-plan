import { useRouter } from "@tanstack/react-router";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/button";
import { SessionUnavailableError } from "@/lib/auth";

/** Shown when a saved session cannot be checked. Retry runs the route check again. */
export function SessionUnavailable({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  const unavailable = error instanceof SessionUnavailableError;
  const message = unavailable
    ? error.message
    : "Something went wrong while opening this page. Try again.";

  return (
    <main className="login-pattern flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/20 bg-white p-8 text-center shadow-2xl shadow-black/30">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <WifiOff className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-navy">
          {unavailable ? "Could not check your session" : "Could not open this page"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{message}</p>
        <Button
          className="mt-6"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Retry
        </Button>
      </div>
    </main>
  );
}
