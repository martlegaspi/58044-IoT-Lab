"use client";

import { useState } from "react";
import { LoaderCircle, LockKeyhole } from "lucide-react";
import { APP_INFO } from "@/config";
import { useAuth } from "@/components/auth/AuthProvider";
import { BrandMark } from "@/components/shell/BrandMark";
import { StateMessage } from "@/components/ui/StateMessage";

function friendly(err: unknown): string {
  const code = typeof err === "object" && err !== null && "code" in err ? String((err as { code: unknown }).code) : "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
    return "That email and password don't match an account. Check both, or ask your instructor to create your account.";
  }
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a minute, then try again.";
  if (code.includes("network")) return "Can't reach Firebase. Check your connection.";
  return err instanceof Error ? err.message : "Sign-in failed.";
}

/** Shows the sign-in screen until the user is authenticated (only when AUTH_ENABLED=true). */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { enabled, ready, email, configError, signIn } = useAuth();
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!enabled || email) return <>{children}</>;

  if (configError) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <StateMessage kind="error" title={configError} hint="Set NEXT_PUBLIC_FIREBASE_API_KEY, _AUTH_DOMAIN and _PROJECT_ID, or set AUTH_ENABLED=false." />
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <StateMessage kind="loading" title="Checking your session…" />
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(mail.trim(), password);
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <form onSubmit={submit} className="w-full max-w-sm rounded-[var(--radius-card)] border border-line bg-ink-900 p-7 shadow-2xl shadow-black/40">
        <div className="mb-7 flex items-center gap-3">
          <BrandMark />
          <div>
            <h1 className="text-lg font-semibold tracking-tight">{APP_INFO.name}</h1>
            <p className="text-sm text-fg-muted">Sign in with your class account</p>
          </div>
        </div>
        <label className="mb-1.5 block text-sm text-fg-muted" htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" required value={mail} onChange={(e) => setMail(e.target.value)}
          className="mb-4 h-11 w-full rounded-xl border border-line bg-ink-850 px-3.5 text-fg outline-none focus:border-accent" />
        <label className="mb-1.5 block text-sm text-fg-muted" htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
          className="mb-5 h-11 w-full rounded-xl border border-line bg-ink-850 px-3.5 text-fg outline-none focus:border-accent" />
        {error && <p role="alert" className="mb-4 rounded-lg bg-crit/10 px-3 py-2 text-sm text-crit">{error}</p>}
        <button type="submit" disabled={busy}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent font-medium text-accent-ink transition hover:brightness-110 disabled:opacity-60">
          {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <LockKeyhole className="size-4" aria-hidden />}
          Sign in
        </button>
      </form>
    </main>
  );
}
