import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import type { MetricKey, NodeInfo, SeriesPoint, TimeRange } from "@/lib/types";

/** The time window a visualization draws, and how the points were aggregated. */
export interface VizRange extends TimeRange {
  /** 0 = every raw reading (with gap markers); otherwise bucket width in seconds. */
  bucketS: number;
}

/**
 * Every visualization receives exactly these props, so the instructor can
 * compare groups' implementations on identical data.
 */
export interface VisualizationProps {
  /** Points in time order. A point with n = 0 is a gap: all metrics null. */
  records: SeriesPoint[];
  metric: MetricKey;
  range: VizRange;
  node: NodeInfo;
  loading: boolean;
}

export interface VisualizationModule {
  /** Unique, kebab-case. Used by STANDARD_VISUALIZATIONS in src/config.ts. */
  id: string;
  /** Shown in the chart-type switcher. */
  name: string;
  /** "Standard" for built-ins; your group name for your own modules. */
  author: string;
  /** One sentence: what question this view answers. */
  description: string;
  icon: LucideIcon;
  /** Return false for metrics this view cannot draw meaningfully. */
  supports: (metric: MetricKey) => boolean;
  component: ComponentType<VisualizationProps>;
}
