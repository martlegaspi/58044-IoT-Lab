"use client";

import { useMemo } from "react";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FIELDS } from "@/config";
import { TooltipCard } from "@/components/charts/TooltipCard";
import { VizFrame } from "@/components/charts/VizFrame";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatDateTime, formatTick, formatValue } from "@/lib/format";
import { bucketize, gapSpans, valuesOf } from "@/lib/series";
import { isSuspect } from "@/lib/status";
import type { VisualizationProps } from "@/visualizations/types";

interface Row {
  ts: number;
  v: number | null;
  /** Same value, only where the channel was flagged suspect — drawn dashed on top. */
  s: number | null;
  n: number;
}

const MAX_BARS = 120;

/**
 * The standard time-series chart behind the Line, Area and Bar plug-ins.
 * Gaps are null rows (the line breaks, never joins) and lightly shaded spans.
 */
export function TimeSeriesChart({ records, metric, range, loading, variant }: VisualizationProps & { variant: "line" | "area" | "bar" }) {
  const reduced = useReducedMotion();
  const field = FIELDS[metric];
  const span = range.to - range.from;

  const source = useMemo(() => {
    if (variant !== "bar") return records;
    // Bars need few, wide slots: re-aggregate to at most MAX_BARS buckets.
    const width = Math.max(range.bucketS, 3600, Math.ceil(span / MAX_BARS / 3600) * 3600);
    return width === range.bucketS ? records : bucketize(records, range.from, range.to, width);
  }, [records, variant, range.bucketS, range.from, range.to, span]);

  const rows = useMemo<Row[]>(
    () => source.map((p) => ({ ts: p.ts, v: p[metric], s: isSuspect(p.flags, field) ? p[metric] : null, n: p.n })),
    [source, metric, field],
  );
  const gaps = useMemo(() => gapSpans(source), [source]);
  const hasSuspect = rows.some((r) => r.s !== null);
  const values = valuesOf(records, metric);
  const empty = values.length === 0;
  const tickDecimals = Math.min(field.decimals, 1);
  // Size the y-axis to its longest label so values like "1,012.0" are never clipped.
  const yWidth = Math.max(36, 10 + 7.5 * Math.max(...[0, ...values].map((v) => formatValue(v, { decimals: tickDecimals }).length)));
  const t = field.thresholds;
  const color = "var(--color-series-1)";
  const gradientId = `fill-${metric}`;

  return (
    <VizFrame loading={loading} empty={empty}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="ts" type="number" scale="time" domain={[range.from, range.to]} tickFormatter={(v: number) => formatTick(v, span)}
            tickLine={false} axisLine={false} minTickGap={48} tickMargin={8} />
          <YAxis width={yWidth} tickLine={false} axisLine={false} domain={variant === "line" ? ["auto", "auto"] : [0, "auto"]}
            tickFormatter={(v: number) => formatValue(v, { decimals: tickDecimals })} />
          {gaps.map(([a, b]) => (
            <ReferenceArea key={`${a}-${b}`} x1={a} x2={b} fill="var(--color-fg)" fillOpacity={0.05} strokeOpacity={0} ifOverflow="hidden" />
          ))}
          {t && (
            <ReferenceLine y={t.warn} stroke="var(--color-warn)" strokeOpacity={0.55} strokeDasharray="4 4"
              label={{ value: `warn ${t.warn}`, position: "insideTopRight", fill: "var(--color-fg-subtle)", fontSize: 11 }} />
          )}
          {t && (
            <ReferenceLine y={t.critical} stroke="var(--color-crit)" strokeOpacity={0.55} strokeDasharray="4 4"
              label={{ value: `critical ${t.critical}`, position: "insideTopRight", fill: "var(--color-fg-subtle)", fontSize: 11 }} />
          )}
          <Tooltip
            cursor={variant === "bar" ? { fill: "var(--color-ink-800)" } : { stroke: "var(--color-line-strong)" }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as Row | undefined;
              if (!active || !row) return null;
              const unit = field.unit ? ` ${field.unit}` : "";
              return (
                <TooltipCard
                  title={formatDateTime(row.ts)}
                  rows={[
                    {
                      label: field.label,
                      value: row.n === 0 ? "no data" : `${formatValue(row.v, field)}${unit}`,
                      swatch: color,
                      note: row.s !== null ? "Node flagged this channel suspect" : undefined,
                    },
                    ...(range.bucketS > 0 || variant === "bar" ? [{ label: "Readings", value: String(row.n) }] : []),
                  ]}
                />
              );
            }}
          />
          {variant === "bar" && <Bar dataKey="v" fill={color} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={!reduced} />}
          {variant === "area" && (
            <Area type="monotoneX" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} connectNulls={false}
              dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--color-ink-900)" }} isAnimationActive={!reduced} />
          )}
          {variant === "line" && (
            <Line type="monotoneX" dataKey="v" stroke={color} strokeWidth={2} connectNulls={false} dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--color-ink-900)" }} isAnimationActive={!reduced} />
          )}
          {hasSuspect && variant !== "bar" && (
            <Line type="monotoneX" dataKey="s" stroke="var(--color-warn)" strokeWidth={2} strokeDasharray="3 3" connectNulls={false}
              dot={false} activeDot={false} isAnimationActive={false} />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </VizFrame>
  );
}
