"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, RotateCw } from "lucide-react";
import { FIELDS, HISTORY_METRICS, LOCK_VISUALIZATION } from "@/config";
import { useStation } from "@/components/station/StationProvider";
import { Panel } from "@/components/ui/Panel";
import { StateMessage } from "@/components/ui/StateMessage";
import { describeBucket } from "@/lib/range";
import { gapCount } from "@/lib/series";
import type { HistoryResponse, MetricKey } from "@/lib/types";
import { visualizationsFor } from "@/visualizations/registry";
import type { VizRange } from "@/visualizations/types";

interface Props {
  data: HistoryResponse | null;
  loading: boolean;
  error: { message: string; hint: string } | null;
  reload: () => void;
  metric: MetricKey;
  onMetric: (m: MetricKey) => void;
}

export function useInitialMetric(): [MetricKey, (m: MetricKey) => void] {
  const params = useSearchParams();
  const fromUrl = params.get("metric");
  const initial = HISTORY_METRICS.find((m) => m === fromUrl) ?? HISTORY_METRICS[0] ?? "pm25";
  const [metric, setMetric] = useState<MetricKey>(initial);
  useEffect(() => {
    const m = HISTORY_METRICS.find((k) => k === fromUrl);
    if (m) setMetric(m);
  }, [fromUrl]);
  return [metric, setMetric];
}

/** Part D: bounded history, gap breaks, chart-type switcher from the plug-in registry, "N records in X ms". */
export function HistorySection({ data, loading, error, reload, metric, onMetric }: Props) {
  const { node, rangeSetting } = useStation();
  const views = useMemo(() => visualizationsFor(metric), [metric]);
  const [viewId, setViewId] = useState<string>("line");
  const view = views.find((v) => v.id === viewId) ?? views[0];
  const field = FIELDS[metric];

  const range: VizRange | null = data ? { preset: rangeSetting.preset, from: data.from, to: data.to, bucketS: data.bucketS } : null;
  const gaps = data ? gapCount(data.points) : 0;

  return (
    <Panel
      id="history"
      title={<>History <span className="font-normal text-fg-subtle">· {field.label}</span></>}
      subtitle={view?.description}
      actions={
        <div role="radiogroup" aria-label="Chart type" className="flex items-center gap-1 rounded-xl border border-line bg-ink-850 p-1">
          {LOCK_VISUALIZATION && <Lock className="mx-1 size-3.5 text-fg-subtle" aria-label="Locked to standard visualizations" />}
          {views.map((v) => {
            const Icon = v.icon;
            const on = v.id === view?.id;
            return (
              <button key={v.id} type="button" role="radio" aria-checked={on} onClick={() => setViewId(v.id)}
                title={`${v.name} — ${v.author}`}
                className={`flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-sm transition-colors ${on ? "bg-ink-700 text-fg" : "text-fg-muted hover:text-fg"}`}>
                <Icon className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">{v.name}</span>
                {v.author !== "Standard" && <span className="rounded bg-accent/15 px-1 text-[10px] text-accent">{v.author}</span>}
              </button>
            );
          })}
        </div>
      }
      footer={
        data && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <span className="num text-fg">{data.count.toLocaleString()}</span> records in <span className="num text-fg">{data.queryMs} ms</span>
            </span>
            <span aria-hidden>·</span>
            <span>showing {describeBucket(data.bucketS)}</span>
            <span aria-hidden>·</span>
            <span>{gaps === 0 ? "no gaps" : `${gaps} ${data.bucketS ? "empty buckets" : "gaps"} shown as breaks`}</span>
            {data.source === "demo" && <span className="rounded bg-warn/10 px-1.5 text-warn">Demo</span>}
            {loading && <span className="flex items-center gap-1"><RotateCw className="size-3 animate-spin" aria-hidden />updating</span>}
          </p>
        )
      }
    >
      <div role="radiogroup" aria-label="Channel" className="scroll-x -mx-1 mb-4 flex gap-1.5 px-1">
        {HISTORY_METRICS.map((m) => {
          const on = m === metric;
          return (
            <button key={m} type="button" role="radio" aria-checked={on} onClick={() => onMetric(m)}
              className={`h-8 shrink-0 rounded-full border px-3 text-sm transition-colors ${on ? "border-accent/60 bg-accent/10 text-fg" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"}`}>
              {FIELDS[m].label}
            </button>
          );
        })}
      </div>

      {error ? (
        <StateMessage kind="error" title={error.message} hint={error.hint}
          action={<button type="button" onClick={reload} className="mt-2 rounded-lg border border-line-strong px-3 py-1.5 text-sm hover:bg-ink-800">Retry</button>} />
      ) : !view ? (
        <StateMessage kind="empty" title={`No visualization supports ${field.label}.`} hint="Pick another channel, or register a view whose supports() accepts it." />
      ) : node && range && data ? (
        <view.component records={data.points} metric={metric} range={range} node={node} loading={loading} />
      ) : node ? (
        <view.component records={[]} metric={metric} range={{ preset: rangeSetting.preset, from: 0, to: 1, bucketS: 0 }} node={node} loading />
      ) : null}
    </Panel>
  );
}
