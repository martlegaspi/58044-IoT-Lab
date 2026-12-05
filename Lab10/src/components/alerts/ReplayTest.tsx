"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { alertValueText, useAlerts } from "@/components/alerts/AlertsProvider";
import { VizFrame } from "@/components/charts/VizFrame";
import { Panel } from "@/components/ui/Panel";
import { effectiveRule, runSequence, type AlertTransition } from "@/lib/alerts";
import { formatTick } from "@/lib/format";
import { replaySamples } from "@/lib/replay";
import type { HistoryResponse } from "@/lib/types";

/**
 * Part E control test: replays the node's real last 48 h through the same state
 * machine twice — with the configured separation and with release = trigger —
 * and shows how many notifications each would have sent.
 */
export function ReplayTest({ data, loading, intervalS }: { data: HistoryResponse | null; loading: boolean; intervalS: number }) {
  const { defs } = useAlerts();
  const [alertId, setAlertId] = useState(defs[0]?.id ?? "");
  const def = defs.find((d) => d.id === alertId) ?? defs[0];

  const result = useMemo(() => {
    if (!def || !data) return null;
    const samples = replaySamples(def, data.points, data.from, data.to, intervalS);
    return {
      samples,
      separated: runSequence(samples, effectiveRule(def, false)),
      joined: runSequence(samples, effectiveRule(def, true)),
    };
  }, [def, data, intervalS]);

  if (!def) return null;
  const span = data ? data.to - data.from : 1;

  return (
    <Panel title="Separation test" subtitle="The same 48 h of this node's readings, run through the alert twice."
      actions={
        <label className="text-sm text-fg-muted">
          <span className="sr-only">Alert to test</span>
          <select value={def.id} onChange={(e) => setAlertId(e.target.value)} className="h-9 rounded-lg border border-line bg-ink-850 px-2.5 text-fg">
            {defs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
      }>
      <VizFrame loading={loading} empty={!result || result.samples.every((s) => s.value === null)} height="h-56">
        {result && data && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.samples} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="at" type="number" domain={[data.from, data.to]} tickFormatter={(v: number) => formatTick(v, span)} tickLine={false} axisLine={false} minTickGap={48} />
              <YAxis width={44} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
              <ReferenceLine y={def.trigger} stroke="var(--color-crit)" strokeDasharray="4 4" label={{ value: "trigger", position: "insideTopRight", fill: "var(--color-fg-subtle)", fontSize: 11 }} />
              <ReferenceLine y={def.release} stroke="var(--color-ok)" strokeDasharray="4 4" label={{ value: "release", position: "insideBottomLeft", fill: "var(--color-fg-subtle)", fontSize: 11 }} />
              <Line type="linear" dataKey="value" stroke="var(--color-series-1)" strokeWidth={1.5} dot={false} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </VizFrame>

      {result && data && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Outcome title={`With separation (release ${alertValueText(def, def.release)})`} fired={result.separated.fired} transitions={result.separated.transitions} from={data.from} span={span} good />
          <Outcome title={`Without separation (release = trigger ${alertValueText(def, def.trigger)})`} fired={result.joined.fired} transitions={result.joined.transitions} from={data.from} span={span} />
        </div>
      )}
      {result && result.joined.fired > result.separated.fired && (
        <p className="mt-3 text-sm text-fg-muted">
          Removing the gap between trigger and release turns {result.separated.fired} notification{result.separated.fired === 1 ? "" : "s"} into{" "}
          <strong className="text-fg">{result.joined.fired}</strong>: every small wobble across the trigger re-fires the alert, which is why recipients learn to ignore it.
        </p>
      )}
      {result && result.joined.fired === result.separated.fired && (
        <p className="mt-3 text-sm text-fg-subtle">No difference in this window: the value never hovered around the trigger. Try another alert or edit the trigger closer to what the node reads.</p>
      )}
    </Panel>
  );
}

function Outcome({ title, fired, transitions, from, span, good = false }: { title: string; fired: number; transitions: AlertTransition[]; from: number; span: number; good?: boolean }) {
  return (
    <div className={`rounded-xl border p-3.5 ${good ? "border-line" : "border-warn/40"}`}>
      <p className="text-sm text-fg-muted">{title}</p>
      <p className="mt-1"><span className="num text-3xl font-light">{fired}</span> <span className="text-sm text-fg-subtle">notification{fired === 1 ? "" : "s"}</span></p>
      <div className="relative mt-3 h-3 rounded-full bg-ink-800" aria-hidden>
        {transitions.filter((t) => t.type === "fired").map((t) => (
          <span key={`${t.at}`} className={`absolute top-0 h-3 w-0.5 rounded-full ${good ? "bg-ok" : "bg-warn"}`} style={{ left: `${((t.at - from) / span) * 100}%` }} />
        ))}
      </div>
    </div>
  );
}
