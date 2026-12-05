import { FIELDS } from "@/config";
import { METRIC_KEYS, type MetricKey, type MetricValues, type SeriesPoint, type TelemetryRecord } from "@/lib/types";

export function emptyValues(): MetricValues {
  const out = {} as MetricValues;
  for (const key of METRIC_KEYS) out[key] = null;
  return out;
}

function gapPoint(ts: number): SeriesPoint {
  return { ts, flags: 0, n: 0, ...emptyValues() };
}

function toPoint(r: TelemetryRecord): SeriesPoint {
  return { ...r, n: 1 };
}

/**
 * Raw view: keeps every record and inserts an all-null point wherever two
 * consecutive records are further apart than `maxGapS`, so a line chart
 * breaks instead of joining across the missing stretch.
 */
export function insertGaps(records: readonly TelemetryRecord[], maxGapS: number): SeriesPoint[] {
  const sorted = [...records].sort((a, b) => a.ts - b.ts);
  const out: SeriesPoint[] = [];
  let prev: TelemetryRecord | undefined;
  for (const r of sorted) {
    if (prev && r.ts - prev.ts > maxGapS) {
      out.push(gapPoint(prev.ts + Math.round((r.ts - prev.ts) / 2)));
    }
    out.push(toPoint(r));
    prev = r;
  }
  return out;
}

interface Acc {
  sum: number;
  count: number;
  sin: number;
  cos: number;
}

/**
 * Weekly/monthly view: averages records into fixed buckets aligned to
 * multiples of `bucketS`. Every bucket in [from, to] is returned; a bucket with
 * no records is an all-null gap point (n = 0), which draws as a break.
 * Rain is summed, wind direction uses a circular mean, flags are OR-ed.
 */
export function bucketize(
  records: readonly TelemetryRecord[],
  from: number,
  to: number,
  bucketS: number,
): SeriesPoint[] {
  if (bucketS <= 0) throw new Error("bucketS must be positive");
  if (to < from) return [];
  const start = Math.floor(from / bucketS) * bucketS;
  const count = Math.floor((to - start) / bucketS) + 1;
  const accs: Array<Map<MetricKey, Acc>> = Array.from({ length: count }, () => new Map());
  const flags = new Array<number>(count).fill(0);
  const ns = new Array<number>(count).fill(0);

  for (const r of records) {
    if (r.ts < from || r.ts > to) continue;
    const i = Math.floor((r.ts - start) / bucketS);
    const bucket = accs[i];
    if (!bucket) continue;
    ns[i] = (ns[i] ?? 0) + 1;
    flags[i] = (flags[i] ?? 0) | r.flags;
    for (const key of METRIC_KEYS) {
      const v = r[key];
      if (v === null || !Number.isFinite(v)) continue;
      const acc = bucket.get(key) ?? { sum: 0, count: 0, sin: 0, cos: 0 };
      acc.sum += v;
      acc.count += 1;
      if (FIELDS[key].agg === "circular") {
        const rad = (v * Math.PI) / 180;
        acc.sin += Math.sin(rad);
        acc.cos += Math.cos(rad);
      }
      bucket.set(key, acc);
    }
  }

  return accs.map((bucket, i) => {
    const point = gapPoint(start + i * bucketS);
    point.n = ns[i] ?? 0;
    point.flags = flags[i] ?? 0;
    for (const [key, acc] of bucket) {
      point[key] = reduceAcc(acc, FIELDS[key].agg);
    }
    return point;
  });
}

function reduceAcc(acc: Acc, agg: "mean" | "sum" | "circular"): number | null {
  if (acc.count === 0) return null;
  switch (agg) {
    case "sum":
      return acc.sum;
    case "circular": {
      if (Math.abs(acc.sin) < 1e-9 && Math.abs(acc.cos) < 1e-9) return null;
      const deg = (Math.atan2(acc.sin, acc.cos) * 180) / Math.PI;
      return (deg + 360) % 360;
    }
    case "mean":
      return acc.sum / acc.count;
  }
}

/** Calendar-day totals of a summed channel (rain), in the viewer's local time. */
export function dailyTotals(points: readonly SeriesPoint[], metric: MetricKey): Array<{ day: string; ts: number; total: number | null }> {
  const days = new Map<string, { ts: number; total: number | null }>();
  for (const p of points) {
    const d = new Date(p.ts * 1000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const entry = days.get(key) ?? { ts: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 1000, total: null };
    const v = p[metric];
    if (v !== null) entry.total = (entry.total ?? 0) + v;
    days.set(key, entry);
  }
  return [...days.entries()].map(([day, e]) => ({ day, ...e })).sort((a, b) => a.ts - b.ts);
}

/** Non-null values of one channel. */
export function valuesOf(points: readonly SeriesPoint[], metric: MetricKey): number[] {
  const out: number[] = [];
  for (const p of points) {
    const v = p[metric];
    if (v !== null && Number.isFinite(v)) out.push(v);
  }
  return out;
}

/** How many points are gaps (no data in that slot). */
export function gapCount(points: readonly SeriesPoint[]): number {
  return points.reduce((n, p) => n + (p.n === 0 ? 1 : 0), 0);
}

/**
 * Time spans with no data, for shading. Each span runs from the last point
 * with data before the gap to the first point with data after it.
 */
export function gapSpans(points: readonly SeriesPoint[]): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  let i = 0;
  while (i < points.length) {
    if (points[i]?.n !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < points.length && points[j]?.n === 0) j++;
    const start = points[i - 1]?.ts ?? points[i]?.ts ?? 0;
    const end = points[j]?.ts ?? points[j - 1]?.ts ?? start;
    spans.push([start, end]);
    i = j;
  }
  return spans;
}
