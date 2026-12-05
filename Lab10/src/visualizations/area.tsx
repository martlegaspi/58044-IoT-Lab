"use client";

import { ChartArea } from "lucide-react";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

function AreaView(props: VisualizationProps) {
  return <TimeSeriesChart {...props} variant="area" />;
}

const area: VisualizationModule = {
  id: "area",
  name: "Area",
  author: "Standard",
  description: "Trend with the magnitude filled to zero. Best for quantities that start at zero.",
  icon: ChartArea,
  supports: (metric) => ["pm25", "co2", "windMs", "uvi", "rainMm", "humPct"].includes(metric),
  component: AreaView,
};

export default area;
