"use client";

import { useMemo, useState } from "react";
import { Compass } from "lucide-react";
import { FIELDS } from "@/config";
import { VizFrame } from "@/components/charts/VizFrame";
import { formatValue } from "@/lib/format";
import { windRose } from "@/lib/wind";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

const SIZE = 260;
const C = SIZE / 2;
const R = SIZE / 2 - 26;
const HALF_WEDGE = 18; // degrees either side of the sector centre

function polar(deg: number, r: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
}

function wedge(centre: number, r: number): string {
  const [x1, y1] = polar(centre - HALF_WEDGE, r);
  const [x2, y2] = polar(centre + HALF_WEDGE, r);
  return `M${C},${C} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} Z`;
}

function niceMax(v: number): number {
  for (const step of [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]) if (v <= step) return step;
  return Math.ceil(v / 10) * 10;
}

/** Mean wind speed for each of 8 directions; petal length = mean speed, opacity = how often. */
function WindRoseView({ records, loading }: VisualizationProps) {
  const sectors = useMemo(() => windRose(records), [records]);
  const [hover, setHover] = useState<number | null>(null);
  const total = sectors.reduce((n, s) => n + s.count, 0);
  const max = niceMax(Math.max(0.5, ...sectors.map((s) => s.meanSpeed ?? 0)));
  const rings = [max / 2, max];
  const f = FIELDS.windMs;
  const prevailing = sectors.reduce((best, s) => (s.count > best.count ? s : best), sectors[0] ?? { dir: "N", count: 0, meanSpeed: null });
  const summary = sectors.map((s) => `${s.dir} ${s.meanSpeed === null ? "no data" : `${formatValue(s.meanSpeed, f)} m/s`}`).join(", ");

  return (
    <VizFrame loading={loading} empty={total === 0} height="h-auto">
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-[17rem]" role="img" aria-label={`Wind rose, mean speed by direction: ${summary}`}>
          {rings.map((r) => (
            <g key={r}>
              <circle cx={C} cy={C} r={(r / max) * R} fill="none" stroke="var(--color-line)" />
              <text x={polar(112, (r / max) * R)[0] + 3} y={polar(112, (r / max) * R)[1] + 10} className="num" fontSize={10} fill="var(--color-fg-subtle)">{r} m/s</text>
            </g>
          ))}
          {sectors.map((s, i) => {
            if (s.meanSpeed === null) return null;
            const share = s.count / total;
            const active = hover === i;
            return (
              <path key={s.dir} d={wedge(i * 45, Math.max(3, (s.meanSpeed / max) * R))}
                fill="var(--color-series-1)" fillOpacity={active ? 0.95 : 0.35 + 0.6 * Math.min(1, share * 3)}
                stroke="var(--color-ink-900)" strokeWidth={2} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <title>{`${s.dir}: mean ${formatValue(s.meanSpeed, f)} m/s, ${Math.round(share * 100)}% of readings`}</title>
              </path>
            );
          })}
          {(["N", "E", "S", "W"] as const).map((d, i) => {
            const [x, y] = polar(i * 90, R + 14);
            return <text key={d} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={11} fill="var(--color-fg-muted)">{d}</text>;
          })}
        </svg>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] sm:grid-cols-1">
          {sectors.map((s, i) => (
            <div key={s.dir} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              className={`flex justify-between rounded-md px-1.5 ${hover === i ? "bg-ink-800" : ""}`}>
              <dt className="text-fg-muted">{s.dir}</dt>
              <dd className="num">{s.meanSpeed === null ? "—" : `${formatValue(s.meanSpeed, f)} m/s`}</dd>
            </div>
          ))}
        </dl>
      </div>
      {total > 0 && <p className="mt-3 text-sm text-fg-subtle">Most often from {prevailing.dir} ({Math.round((prevailing.count / total) * 100)}% of readings). Petal length is mean speed; brighter petals are more frequent.</p>}
    </VizFrame>
  );
}

const windRoseModule: VisualizationModule = {
  id: "wind-rose",
  name: "Wind rose",
  author: "Standard",
  description: "Mean wind speed from each of 8 directions.",
  icon: Compass,
  supports: (metric) => metric === "windMs" || metric === "windDeg",
  component: WindRoseView,
};

export default windRoseModule;
