"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleCheck, CircleDashed, CircleX, Cpu, Database, Monitor, RadioTower, RotateCw, Server, TriangleAlert } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ResultsTable } from "@/components/pathcheck/ResultsTable";
import { useNow } from "@/components/station/NowProvider";
import { useStation } from "@/components/station/StationProvider";
import { apiGet, errorText } from "@/lib/client/api";
import { formatAge } from "@/lib/format";
import { evaluatePath, localise, type StageId, type StageStatus } from "@/lib/pathcheck";
import type { HealthResponse } from "@/lib/types";

const ICON: Record<StageId, typeof Cpu> = { device: Cpu, transport: RadioTower, backend: Server, storage: Database, client: Monitor };
const STATUS: Record<StageStatus, { icon: typeof Cpu; label: string; cls: string }> = {
  ok: { icon: CircleCheck, label: "Pass", cls: "text-ok" },
  warn: { icon: TriangleAlert, label: "Check", cls: "text-warn" },
  fail: { icon: CircleX, label: "Fail", cls: "text-crit" },
  unknown: { icon: CircleDashed, label: "Can't tell", cls: "text-fg-subtle" },
};
const REFRESH_MS = 15_000;

/** Fault localisation: five stages, live status for each, an independent check for each, and the results table. */
export function PathCheckView() {
  const { node, readings, meta, skewS, offlineParam } = useStation();
  const { getToken } = useAuth();
  const now = useNow();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [api, setApi] = useState<{ ok: boolean; ms: number | null; error: string | null }>({ ok: true, ms: null, error: null });
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    if (!node) return;
    setBusy(true);
    const t0 = performance.now();
    try {
      const h = await apiGet<HealthResponse>("/api/health", { node: node.id, offline: offlineParam }, getToken);
      setHealth(h);
      setApi({ ok: true, ms: Math.round(performance.now() - t0), error: null });
    } catch (err) {
      const e = errorText(err);
      setHealth(null);
      setApi({ ok: false, ms: null, error: `${e.message} ${e.hint}` });
    } finally {
      setCheckedAt(Math.floor(Date.now() / 1000));
      setBusy(false);
    }
  }, [node, offlineParam, getToken]);

  useEffect(() => {
    void run();
    const id = window.setInterval(() => void run(), REFRESH_MS);
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [run]);

  const stages = useMemo(
    () =>
      node && meta
        ? evaluatePath({
            now: now - skewS,
            staleAfterS: meta.settings.staleAfterS,
            publishIntervalS: meta.settings.publishIntervalS,
            browserOnline: online,
            api,
            clockSkewS: skewS,
            health,
            latest: readings[node.id] ?? null,
            node: node.id,
          })
        : [],
    [node, meta, now, skewS, online, api, health, readings],
  );
  const verdict = localise(stages);
  if (!node) return null;

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Path check</h1>
          <p className="mt-1 max-w-2xl text-fg-muted">
            Data travels Device → Transport → Backend → Storage → Client. Use the live status to narrow the search, then confirm with each stage&apos;s
            independent check until a single stage explains the failure.
          </p>
        </div>
        <button type="button" onClick={() => void run()} disabled={busy}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-line-strong px-3.5 text-sm hover:bg-ink-800 disabled:opacity-60">
          <RotateCw className={`size-4 ${busy ? "animate-spin" : ""}`} aria-hidden />
          Run again
          {checkedAt && <span className="num text-fg-subtle">· {formatAge(now - checkedAt)}</span>}
        </button>
      </header>

      <div role="status" aria-live="polite"
        className={`rounded-2xl border px-5 py-4 ${verdict.stage === null && stages.every((s) => s.status === "ok") ? "border-ok/30 bg-ok/5" : "border-warn/30 bg-warn/5"}`}>
        <p className="text-sm text-fg-subtle">Most likely location</p>
        <p className="mt-0.5 text-lg font-medium tracking-tight">{verdict.text}</p>
      </div>

      <ol className="grid gap-3 md:grid-cols-5">
        {stages.map((s, i) => {
          const Icon = ICON[s.id];
          const st = STATUS[s.status];
          const StIcon = st.icon;
          const focus = verdict.stage === s.id;
          return (
            <li key={s.id} className={`relative flex flex-col rounded-[var(--radius-card)] border bg-ink-900 p-4 ${focus ? "border-warn/60" : "border-line"}`}>
              {i < stages.length - 1 && <span aria-hidden className="absolute top-9 -right-3 hidden h-px w-3 bg-line-strong md:block" />}
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-ink-800"><Icon className="size-4 text-fg-muted" aria-hidden /></span>
                  <span>
                    <span className="num block text-[11px] text-fg-subtle">{i + 1} / 5</span>
                    <span className="block font-medium">{s.name}</span>
                  </span>
                </span>
                <span className={`flex items-center gap-1 text-sm font-medium ${st.cls}`}><StIcon className="size-4" aria-hidden />{st.label}</span>
              </div>
              <p className="mt-2 text-xs text-fg-subtle">{s.role}</p>
              <ul className="mt-3 space-y-1 text-sm text-fg-muted">
                {s.evidence.length ? s.evidence.map((e) => <li key={e}>{e}</li>) : <li className="text-fg-subtle">Nothing observable from here until the stages after it pass.</li>}
              </ul>
              <div className="mt-auto border-t border-line pt-3 text-sm">
                <p className="text-fg-subtle">Independent check</p>
                <p className="mt-0.5">{s.check}</p>
                <p className="mt-1.5 text-fg-subtle">Expect: <span className="text-fg-muted">{s.expected}</span></p>
              </div>
            </li>
          );
        })}
      </ol>

      {stages.length > 0 && <ResultsTable key={node.id} nodeId={node.id} stages={stages} />}
    </div>
  );
}
