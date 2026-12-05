"use client";

import { ChartLine } from "lucide-react";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import type { VisualizationModule, VisualizationProps } from "@/visualizations/types";

function LineView(props: VisualizationProps) {
  return <TimeSeriesChart {...props} variant="line" />;
}

const line: VisualizationModule = {
  id: "line",
  name: "Line",
  author: "Standard",
  description: "How the value changed over time. Breaks mark missing data.",
  icon: ChartLine,
  supports: (metric) => metric !== "windDeg",
  component: LineView,
};

export default line;
