"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCard } from "@/components/alerts/AlertCard";
import { AlertLog } from "@/components/alerts/AlertLog";
import { useAlerts } from "@/components/alerts/AlertsProvider";
import { ReplayTest } from "@/components/alerts/ReplayTest";
import { useAuth } from "@/components/auth/AuthProvider";
import { useStation } from "@/components/station/StationProvider";
import { Switch } from "@/components/ui/Switch";
import { apiGet } from "@/lib/client/api";
import { replaySamples } from "@/lib/replay";
import { summarize } from "@/lib/stats";
import type { HistoryResponse } from "@/lib/types";

const WINDOW_S = 48 * 3600;

export function AlertsView() {
  const { node, meta, offlineParam } = useStation();
  const { getToken } = useAuth();
  const { defs, noSeparation, setNoSeparation } = useAlerts();
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const intervalS = meta?.settings.publishIntervalS ?? 60;

  useEffect(() => {
    if (!node) return;
    const ctrl = new AbortController();
    const now = Math.floor(Date.now() / 1000);
    setLoading(true);
    apiGet<HistoryResponse>("/api/history", { node: node.id, from: now - WINDOW_S, to: now, offline: offlineParam }, getToken, ctrl.signal)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [node, offlineParam, getToken]);

  const observed = useMemo(() => {
    const out: Record<string, ReturnType<typeof summarize>> = {};
    for (const d of defs) {
      out[d.id] = data ? summarize(replaySamples(d, data.points, data.from, data.to, intervalS).flatMap((s) => (s.value === null ? [] : [s.value]))) : null;
    }
    return out;
  }, [defs, data, intervalS]);

  if (!node) return null;

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Alerts</h1>
          <p className="mt-1 max-w-2xl text-fg-muted">
            Each alert names who acts and what they do. A gap between trigger and release (hysteresis) makes it fire once per event instead of on every
            wobble. Thresholds are placeholders: set them from what {node.name} actually reads.
          </p>
        </div>
        <div className="w-full max-w-md rounded-2xl border border-line bg-ink-900 p-4">
          <Switch tone="warn" checked={noSeparation} onChange={setNoSeparation} label="Test without separation"
            description="Live alerts use release = trigger, so a value hovering at the threshold fires again and again. Turn off after the test." />
        </div>
      </header>

      <div className="grid gap-3 xl:grid-cols-3">
        {defs.map((d) => (
          <AlertCard key={`${d.id}:${d.trigger}:${d.release}`} def={d} nodeId={node.id} observed={observed[d.id] ?? null} />
        ))}
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ReplayTest data={data} loading={loading} intervalS={intervalS} />
        <AlertLog />
      </div>
      <p className="text-sm text-fg-subtle">
        Alerts are evaluated in this browser for every node, once per second, and shown here and as on-screen notifications. The recipient column records who should be told.
      </p>
    </div>
  );
}
