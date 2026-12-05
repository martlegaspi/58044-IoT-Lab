import { LOCK_VISUALIZATION, STANDARD_VISUALIZATIONS } from "@/config";
import type { MetricKey } from "@/lib/types";
import area from "@/visualizations/area";
import bar from "@/visualizations/bar";
import histogram from "@/visualizations/histogram";
import line from "@/visualizations/line";
import rainTotals from "@/visualizations/rain-totals";
import type { VisualizationModule } from "@/visualizations/types";
import windRose from "@/visualizations/wind-rose";

/**
 * Every visualization the shell can show. To add your group's view, import it
 * above and append it here. Nothing else in the app needs to change.
 */
export const REGISTRY: readonly VisualizationModule[] = [
  line,
  area,
  bar,
  histogram,
  windRose,
  rainTotals,
  // groupXExample,
];

/** Views offered for a metric, honouring LOCK_VISUALIZATION. */
export function visualizationsFor(metric: MetricKey, locked: boolean = LOCK_VISUALIZATION): VisualizationModule[] {
  const pool = locked ? REGISTRY.filter((v) => STANDARD_VISUALIZATIONS.includes(v.id)) : REGISTRY;
  return pool.filter((v) => v.supports(metric));
}

export function visualizationById(id: string): VisualizationModule | undefined {
  return REGISTRY.find((v) => v.id === id);
}
