"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { ALERTS, FIELDS, type AlertDef } from "@/config";
import { alertValueText, stateKey, useAlerts } from "@/components/alerts/AlertsProvider";
import { useNow } from "@/components/station/NowProvider";
import { formatAge, formatValue } from "@/lib/format";
import { ruleProblem } from "@/lib/alerts";
import type { Summary } from "@/lib/stats";

const SEVERITY_STYLE = {
  info: "border-line text-fg-muted",
  warning: "border-warn/40 text-warn",
  critical: "border-crit/50 text-crit",
} as const;

export function conditionText(def: AlertDef): string {
  const subject = def.source.kind === "age" ? "Reading age" : FIELDS[def.source.metric].label;
  const op = def.direction === "above" ? "≥" : "≤";
  const back = def.direction === "above" ? "drops below" : "rises above";
  return `${subject} ${op} ${alertValueText(def, def.trigger)}; clears when it ${back} ${alertValueText(def, def.release)}`;
}

/** One alert: definition, live state for the selected node, editable thresholds and observed range. */
export function AlertCard({ def, nodeId, observed }: { def: AlertDef; nodeId: string; observed: Summary | null }) {
  const { states, overrides, setOverride, noSeparation } = useAlerts();
  const now = useNow();
  const state = states[stateKey(nodeId, def.id)];
  const base = ALERTS.find((a) => a.id === def.id) ?? def;
  const [trigger, setTrigger] = useState(String(def.trigger));
  const [release, setRelease] = useState(String(def.release));
  const draft = { direction: def.direction, trigger: Number(trigger), release: Number(release) };
  const problem = trigger.trim() === "" || release.trim() === "" ? "Enter both thresholds." : ruleProblem(draft);
  const dirty = draft.trigger !== def.trigger || draft.release !== def.release;
  const unit = def.source.kind === "age" ? "s" : FIELDS[def.source.metric].unit;
  const decimals = def.source.kind === "age" ? 0 : FIELDS[def.source.metric].decimals;

  return (
    <article className={`rounded-[var(--radius-card)] border bg-ink-900 p-5 ${state?.active ? (def.severity === "critical" ? "border-crit/50" : "border-warn/40") : "border-line"}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-medium tracking-tight">{def.name}</h3>
          <p className="mt-0.5 text-sm text-fg-muted">{conditionText(def)}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${SEVERITY_STYLE[def.severity]}`}>{def.severity}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${state?.active ? "bg-crit/15 text-crit" : "bg-ok/10 text-ok"}`}>
            {state?.active ? `Active ${state.since ? formatAge(now - state.since).replace(" ago", "") : ""}` : "Clear"}
          </span>
        </div>
      </header>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-fg-subtle">Recipient</dt>
          <dd>{def.recipient}</dd>
        </div>
        <div>
          <dt className="text-fg-subtle">Relevant view</dt>
          <dd>
            <Link href={def.route} className="inline-flex items-center gap-1 text-accent underline-offset-4 hover:underline">
              {def.routeLabel} <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-fg-subtle">What to do</dt>
          <dd className="text-fg-muted">{def.action}</dd>
        </div>
      </dl>

      <form className="mt-5 rounded-xl border border-line bg-ink-850 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!problem) setOverride(def.id, { trigger: draft.trigger, release: draft.release });
        }}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-fg-muted">
            Trigger ({unit})
            <input inputMode="decimal" value={trigger} onChange={(e) => setTrigger(e.target.value)}
              className="num mt-1 block h-9 w-28 rounded-lg border border-line bg-ink-900 px-2.5 text-fg" />
          </label>
          <label className="text-sm text-fg-muted">
            Release ({unit})
            <input inputMode="decimal" value={release} onChange={(e) => setRelease(e.target.value)}
              className="num mt-1 block h-9 w-28 rounded-lg border border-line bg-ink-900 px-2.5 text-fg" />
          </label>
          <button type="submit" disabled={!!problem || !dirty} className="h-9 rounded-lg bg-accent px-3.5 text-sm font-medium text-accent-ink disabled:opacity-40">
            Save
          </button>
          {overrides[def.id] && (
            <button type="button" onClick={() => { setOverride(def.id, null); setTrigger(String(base.trigger)); setRelease(String(base.release)); }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-fg-muted hover:text-fg">
              <RotateCcw className="size-3.5" aria-hidden /> Config values ({base.trigger} / {base.release})
            </button>
          )}
        </div>
        {problem && dirty && <p role="alert" className="mt-2 text-sm text-crit">{problem}</p>}
        {noSeparation && <p className="mt-2 text-sm text-warn">Separation test is on: release is treated as {alertValueText(def, def.trigger)}.</p>}
        <p className="mt-3 text-sm text-fg-subtle">
          {observed ? (
            <>
              Observed on this node, last 48 h: min <span className="num text-fg-muted">{formatValue(observed.min, { decimals })}</span> · median{" "}
              <span className="num text-fg-muted">{formatValue(observed.p50, { decimals })}</span> · 95th pct{" "}
              <span className="num text-fg-muted">{formatValue(observed.p95, { decimals })}</span> · max{" "}
              <span className="num text-fg-muted">{formatValue(observed.max, { decimals })}</span> {unit}. Saved thresholds stay in this browser; copy final values into <code className="num">src/config.ts</code>.
            </>
          ) : (
            "No readings in the last 48 h to suggest thresholds from."
          )}
        </p>
      </form>
    </article>
  );
}
