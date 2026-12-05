"use client";

import { useMemo } from "react";
import { CloudRain } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FIELDS } from "@/config";
import { TooltipCard } from "@/components/charts/TooltipCard";
import { VizFrame } from "@/components/charts/VizFrame";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatDay, formatValue } from "@/lib/format";
import { dailyTotals } from "@/lib/series";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

/** Rain summed per calendar day. Days with no data at all are labelled, not drawn as zero. */
function RainTotalsView({ records, loading }: VisualizationProps) {
  const reduced = useReducedMotion();
  const f = FIELDS.rainMm;
  const days = useMemo(() => dailyTotals(records, "rainMm").map((d) => ({ ...d, label: formatDay(d.ts) })), [records]);
  const total = days.reduce((s, d) => s + (d.total ?? 0), 0);
  const missing = days.filter((d) => d.total === null).length;
  const hasData = days.some((d) => d.total !== null);

  return (
    <div>
      <p className="mb-3 text-sm text-fg-muted">
        <span className="num text-fg">{formatValue(total, f)} mm</span> over {days.length} {days.length === 1 ? "day" : "days"}
        {missing > 0 && <span className="text-fg-subtle"> · {missing} {missing === 1 ? "day" : "days"} without data</span>}
      </p>
      <VizFrame loading={loading} empty={!hasData} height="h-56">
        {hasData && total === 0 ? (
          <div className="grid h-full place-items-center rounded-xl border border-dashed border-line text-sm text-fg-subtle">
            No rain recorded in this range.
          </div>
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={16} tickMargin={8} />
            <YAxis width={40} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: "var(--color-ink-800)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as (typeof days)[number] | undefined;
                if (!active || !d) return null;
                return <TooltipCard title={d.label} rows={[{ label: "Rain", value: d.total === null ? "no data" : `${formatValue(d.total, f)} mm`, swatch: "var(--color-series-1)" }]} />;
              }}
            />
            <Bar dataKey="total" fill="var(--color-series-1)" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={!reduced} />
          </BarChart>
        </ResponsiveContainer>
        )}
      </VizFrame>
    </div>
  );
}

const rainTotals: VisualizationModule = {
  id: "rain-totals",
  name: "Rain per day",
  author: "Standard",
  description: "Total rainfall for each calendar day in the range.",
  icon: CloudRain,
  supports: (metric) => metric === "rainMm",
  component: RainTotalsView,
};

export default rainTotals;
