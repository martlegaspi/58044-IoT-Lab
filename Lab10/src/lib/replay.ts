import type { AlertDef } from "@/config";
import type { SeriesPoint } from "@/lib/types";

/**
 * Turns a history window into the sample sequence an alert would have seen.
 * Metric alerts: one sample per reading. Age alerts: the age of the newest
 * reading at every publish tick, so gaps in history become rising ages.
 */
export function replaySamples(def: AlertDef, points: readonly SeriesPoint[], from: number, to: number, intervalS: number): Array<{ at: number; value: number | null }> {
  const real = points.filter((p) => p.n > 0);
  if (def.source.kind === "metric") {
    const metric = def.source.metric;
    // Gap points stay in as null: the chart breaks there and the state machine ignores them.
    return points.map((p) => ({ at: p.ts, value: p.n > 0 ? p[metric] : null }));
  }
  const out: Array<{ at: number; value: number | null }> = [];
  let i = 0;
  let last: number | null = null;
  for (let t = from; t <= to; t += intervalS) {
    while (i < real.length && (real[i]?.ts ?? Infinity) <= t) {
      last = real[i]?.ts ?? last;
      i++;
    }
    out.push({ at: t, value: last === null ? null : t - last });
  }
  return out;
}
