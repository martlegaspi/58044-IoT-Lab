"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useStation } from "@/components/station/StationProvider";
import { apiDownload, errorText } from "@/lib/client/api";

/** Downloads every raw record of the selected node in the selected range. */
export function ExportButton() {
  const { node, resolveRange, offlineParam } = useStation();
  const { getToken } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!node) return null;

  async function run() {
    if (!node) return;
    setBusy(true);
    setError(null);
    const r = resolveRange(Math.floor(Date.now() / 1000));
    try {
      await apiDownload("/api/history", { node: node.id, from: r.from, to: r.to, format: "csv", offline: offlineParam }, getToken, `${node.id}.csv`);
    } catch (err) {
      const e = errorText(err);
      setError(`${e.message} ${e.hint}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="relative">
      <button type="button" onClick={run} disabled={busy} aria-label="Export CSV of the selected range"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-ink-900 px-2.5 text-sm text-fg-muted transition-colors hover:border-line-strong hover:text-fg disabled:opacity-60 sm:px-3">
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
        <span className="hidden sm:inline">CSV</span>
      </button>
      {error && (
        <span role="alert" className="absolute top-full right-0 z-40 mt-2 w-64 rounded-xl border border-crit/40 bg-ink-800 p-3 text-sm text-fg-muted">
          {error}
        </span>
      )}
    </span>
  );
}
