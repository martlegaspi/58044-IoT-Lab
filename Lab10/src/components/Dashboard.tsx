"use client";

import { FIELDS } from "@/config";
import { HistorySection, useInitialMetric } from "@/components/history/HistorySection";
import { LiveSection } from "@/components/live/LiveSection";
import { LinkPanel } from "@/components/panels/LinkPanel";
import { useStation } from "@/components/station/StationProvider";
import { Panel } from "@/components/ui/Panel";
import { useHistory } from "@/hooks/useHistory";
import { describeBucket } from "@/lib/range";
import type { MetricKey } from "@/lib/types";
import histogram from "@/visualizations/histogram";
import rainTotals from "@/visualizations/rain-totals";
import type { VizRange } from "@/visualizations/types";
import windRose from "@/visualizations/wind-rose";

export function Dashboard() {
  const { node, readings, rangeSetting } = useStation();
  const history = useHistory();
  const [metric, setMetric] = useInitialMetric();
  if (!node) return null;

  const { data, loading } = history;
  const points = data?.points ?? [];
  const range: VizRange = data
    ? { preset: rangeSetting.preset, from: data.from, to: data.to, bucketS: data.bucketS }
    : { preset: rangeSetting.preset, from: 0, to: 1, bucketS: 0 };
  const distMetric: MetricKey = histogram.supports(metric) ? metric : "pm25";
  const Histogram = histogram.component;
  const WindRose = windRose.component;
  const RainTotals = rainTotals.component;
  const props = { records: points, range, node, loading: loading || (!data && !history.error) };

  return (
    <div className="space-y-3">
      <LiveSection />
      <HistorySection {...history} metric={metric} onMetric={setMetric} />
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel id="distribution" title={<>Distribution <span className="font-normal text-fg-subtle">· {FIELDS[distMetric].label}</span></>}
          subtitle="Follows the channel picked above.">
          <Histogram {...props} metric={distMetric} />
        </Panel>
        <Panel id="wind" title="Wind rose" subtitle={data ? `Mean speed by direction, ${describeBucket(data.bucketS)}` : "Mean speed by direction"}>
          <WindRose {...props} metric="windMs" />
        </Panel>
        <Panel id="rain" title="Rain per day">
          <RainTotals {...props} metric="rainMm" />
        </Panel>
        <LinkPanel reading={readings[node.id]} points={points} />
      </div>
    </div>
  );
}
