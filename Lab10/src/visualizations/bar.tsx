"use client";

import { ChartColumn } from "lucide-react";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

function BarView(props: VisualizationProps) {
  return <TimeSeriesChart {...props} variant="bar" />;
}

const bar: VisualizationModule = {
  id: "bar",
  name: "Bar",
  author: "Standard",
  description: "Hourly (or coarser) amounts side by side. Good for rain and UV exposure.",
  icon: ChartColumn,
  supports: (metric) => ["rainMm", "uvi", "pm25"].includes(metric),
  component: BarView,
};

export default bar;
