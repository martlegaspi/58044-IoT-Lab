/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  GROUP VISUALIZATION TEMPLATE
 *
 *  1. Copy this file:   src/visualizations/_template.tsx → src/visualizations/group-7-heat.tsx
 *  2. Change id, name, author, description, icon and supports() below.
 *  3. Draw whatever you like inside the component.
 *  4. Register it — one line in src/visualizations/registry.ts:
 *         import group7Heat from "@/visualizations/group-7-heat";
 *         ...REGISTRY = [ ..., group7Heat ];
 *
 *  You never edit the shell. Your view appears in the chart switcher on the
 *  Dashboard whenever supports(metric) is true, and disappears when the
 *  instructor sets LOCK_VISUALIZATION = true in src/config.ts.
 *
 *  Props (identical for every group, so views are compared fairly):
 *    records  SeriesPoint[] in time order. p[metric] is number | null.
 *             p.n === 0 marks a gap (no data in that slot) — don't draw across it.
 *             p.flags has suspect bits (see FLAG_BITS in config.ts).
 *    metric   the channel the user picked, e.g. "pm25".
 *    range    { from, to, preset, bucketS } — Unix seconds; bucketS 0 = raw.
 *    node     { id, name, group, location }.
 *    loading  true while a new range is being fetched.
 *
 *  Helpers you can reuse: FIELDS[metric] (label, unit, decimals, thresholds),
 *  formatValue(), valuesOf(), <VizFrame> for loading/empty states.
 *  Colours: use CSS variables (var(--color-series-1), var(--color-fg-muted) …)
 *  so your view follows the dark theme and the stale-data desaturation.
 *
 *  This file starts with "_" and is not registered, so it never shows up.
 * ─────────────────────────────────────────────────────────────────────────────
 */
"use client";

import { Shapes } from "lucide-react";
import { FIELDS } from "@/config";
import { VizFrame } from "@/components/charts/VizFrame";
import { formatValue } from "@/lib/format";
import { valuesOf } from "@/lib/series";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

function TemplateView({ records, metric, loading }: VisualizationProps) {
  const field = FIELDS[metric];
  const values = valuesOf(records, metric);
  const latest = values.at(-1) ?? null;

  return (
    <VizFrame loading={loading} empty={values.length === 0}>
      {/* Replace this with your own chart. */}
      <div className="grid h-full place-items-center text-center">
        <p className="text-fg-muted">
          {values.length} readings of {field.label}. Latest: {formatValue(latest, field)} {field.unit}
        </p>
      </div>
    </VizFrame>
  );
}

const template: VisualizationModule = {
  id: "group-x-example",
  name: "My view",
  author: "Group X",
  description: "One sentence: what question does this view answer?",
  icon: Shapes,
  supports: () => true,
  component: TemplateView,
};

export default template;
