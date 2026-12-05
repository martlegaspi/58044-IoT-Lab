"use client";

import { useMemo } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FIELDS } from "@/config";
import { TooltipCard } from "@/components/charts/TooltipCard";
import { VizFrame } from "@/components/charts/VizFrame";
import { InfoTip } from "@/components/ui/InfoTip";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatValue } from "@/lib/format";
import { dominantShare, histogram, type Bin } from "@/lib/histogram";
import { describeBucket } from "@/lib/range";
import { valuesOf } from "@/lib/series";
import { summarize } from "@/lib/stats";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

/** Share of readings in one bin above which we point out a possible stuck sensor. */
const STUCK_SHARE = 0.6;

function HistogramView({ records, metric, range, loading }: VisualizationProps) {
  const reduced = useReducedMotion();
  const field = FIELDS[metric];
  const values = useMemo(() => valuesOf(records, metric), [records, metric]);
  const bins = useMemo(() => histogram(values, field.binWidth), [values, field.binWidth]);
  const stats = useMemo(() => summarize(values), [values]);
  const share = dominantShare(bins);
  const unit = field.unit ? ` ${field.unit}` : "";
  const fmt = (v: number) => formatValue(v, field);
  const rows = bins.map((b) => ({ ...b, label: fmt(b.x0) }));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-muted">
        <span className="flex items-center gap-1">
          Distribution of {describeBucket(range.bucketS)}
          <InfoTip label="How to read this histogram">
            Each bar counts how many readings fell in that band. A healthy sensor spreads over several bars. A stuck sensor repeats the
            same number, so it shows up as <strong className="text-fg">one tall bar</strong> with almost nothing around it.
          </InfoTip>
        </span>
        {stats && (
          <span className="num text-fg-subtle">
            n {stats.n.toLocaleString()} · min {fmt(stats.min)} · mean {fmt(stats.mean)} · max {fmt(stats.max)}
            {unit}
          </span>
        )}
      </div>
      <VizFrame loading={loading} empty={values.length === 0} height="h-60 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap={2} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} tickMargin={8} />
            <YAxis width={44} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "var(--color-ink-800)" }}
              content={({ active, payload }) => {
                const b = payload?.[0]?.payload as Bin | undefined;
                if (!active || !b || !stats) return null;
                return (
                  <TooltipCard
                    title={`${fmt(b.x0)} – ${fmt(b.x1)}${unit}`}
                    rows={[{ label: "Readings", value: `${b.count.toLocaleString()} (${Math.round((b.count / stats.n) * 100)}%)`, swatch: "var(--color-series-1)" }]}
                  />
                );
              }}
            />
            <Bar dataKey="count" fill="var(--color-series-1)" radius={[3, 3, 0, 0]} isAnimationActive={!reduced} />
          </BarChart>
        </ResponsiveContainer>
      </VizFrame>
      {share >= STUCK_SHARE && bins.length > 0 && values.length > 20 && (
        <p className="mt-3 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-fg-muted">
          <strong className="font-medium text-warn">{Math.round(share * 100)}% of readings sit in one bar.</strong> If the weather was
          changing, this channel may be stuck or saturated. Compare with the trend chart.
        </p>
      )}
    </div>
  );
}

const histogramModule: VisualizationModule = {
  id: "histogram",
  name: "Histogram",
  author: "Standard",
  description: "How often each value occurred. A stuck sensor appears as one tall bar.",
  icon: ChartNoAxesColumn,
  supports: (metric) => metric !== "windDeg",
  component: HistogramView,
};

export default histogramModule;
