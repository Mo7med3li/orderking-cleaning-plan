import { ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Input } from "@/components/input";

export function LoginPage() {
  return (
    <main className="login-pattern flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md border-white/20 p-8 shadow-2xl shadow-black/30">
        <div className="flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-blue-900/20">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-brand">OrderKing</p>
          <h1 className="mt-1 text-2xl font-bold text-navy">Cleaning Plan Admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">Admin login lands in the dashboard login step.</p>
        </div>

        <div className="mt-6 flex flex-col gap-4">
          <Input label="Email" type="email" placeholder="admin@orderking.local" autoComplete="username" disabled />
          <Input
            label="Password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled
          />
          <Button size="lg" className="w-full" disabled>
            Sign in
          </Button>
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-brand" aria-hidden />
          Admin access only
        </p>
      </Card>
    </main>
  );
}
