"use client";

import { useMemo } from "react";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";
import { FIELDS } from "@/config";
import { AnimatedNumber } from "@/components/live/AnimatedNumber";
import { Panel } from "@/components/ui/Panel";
import { StatusDot, STATUS_TEXT_CLASS } from "@/components/ui/StatusDot";
import { STATUS_LABEL, statusFor } from "@/lib/status";
import type { MetricKey, SeriesPoint, TelemetryRecord } from "@/lib/types";

const ROWS: ReadonlyArray<{ metric: MetricKey; note: string }> = [
  { metric: "rssi", note: "Signal strength at the gateway" },
  { metric: "snr", note: "Signal-to-noise at the gateway" },
];

/** LoRa link quality: current value, status and a gap-aware sparkline over the selected range. */
export function LinkPanel({ reading, points }: { reading: TelemetryRecord | null | undefined; points: SeriesPoint[] }) {
  return (
    <Panel id="link" title="LoRa link" subtitle="Is the radio link strong enough for packets to keep arriving?">
      <ul className="divide-y divide-line">
        {ROWS.map(({ metric, note }) => (
          <LinkRow key={metric} metric={metric} note={note} value={reading ? reading[metric] : null} points={points} />
        ))}
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">
        Warning below {FIELDS.rssi.thresholds?.warn} dBm RSSI or {FIELDS.snr.thresholds?.warn} dB SNR. A link that weakens before data stops points
        to the Transport stage in Path check.
      </p>
    </Panel>
  );
}

function LinkRow({ metric, note, value, points }: { metric: MetricKey; note: string; value: number | null; points: SeriesPoint[] }) {
  const f = FIELDS[metric];
  const status = statusFor(value, f.thresholds);
  const data = useMemo(() => points.map((p) => ({ ts: p.ts, v: p[metric] })), [points, metric]);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-4 sm:grid-cols-[10rem_minmax(0,1fr)_7rem]">
      <div>
        <p className="text-sm">{f.label}</p>
        <p className="text-xs text-fg-subtle">{note}</p>
      </div>
      <div className="col-span-2 row-start-2 mt-2 h-14 sm:col-span-1 sm:row-start-auto sm:mt-0" aria-hidden>
        {data.length > 1 && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
              <YAxis hide domain={["auto", "auto"]} />
              <Line type="monotoneX" dataKey="v" stroke="var(--color-series-1)" strokeWidth={1.5} dot={false} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="text-right">
        <p className="num text-lg leading-tight">
          <AnimatedNumber value={value} decimals={f.decimals} /> <span className="text-xs text-fg-subtle">{f.unit}</span>
        </p>
        <p className={`flex items-center justify-end gap-1.5 text-xs ${STATUS_TEXT_CLASS[status]}`}>
          <StatusDot status={status} />
          {value === null ? "No data" : STATUS_LABEL[status]}
        </p>
      </div>
    </li>
  );
}
