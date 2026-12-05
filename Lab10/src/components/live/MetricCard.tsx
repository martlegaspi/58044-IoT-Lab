"use client";

import { ArrowUp, TriangleAlert } from "lucide-react";
import { FIELDS } from "@/config";
import { AnimatedNumber } from "@/components/live/AnimatedNumber";
import { StatusDot, STATUS_TEXT_CLASS } from "@/components/ui/StatusDot";
import { describeValue, isSuspect, STATUS_LABEL, statusFor } from "@/lib/status";
import { COMPASS, sectorOf } from "@/lib/wind";
import type { MetricKey, TelemetryRecord } from "@/lib/types";

/** Compact live card: value, unit, status. Suspect channels are dashed, dimmed and labelled. */
export function MetricCard({ metric, reading }: { metric: MetricKey; reading: TelemetryRecord | null | undefined }) {
  const field = FIELDS[metric];
  const value = reading ? reading[metric] : null;
  const suspect = reading ? isSuspect(reading.flags, field) : false;
  const status = statusFor(value, field.thresholds);
  const label = suspect
    ? "Suspect"
    : value === null
      ? "No data"
      : field.bands
        ? describeValue(field, value)
        : field.thresholds
          ? STATUS_LABEL[status]
          : (field.caption ?? "");

  return (
    <article aria-label={`${field.label}${suspect ? ", suspect" : ""}`}
      className={`flex min-h-[8.5rem] flex-col rounded-2xl border border-line bg-ink-900 p-4 transition-colors ${suspect ? "suspect bg-ink-900/60" : ""}`}>
      <header className="flex items-center justify-between gap-2">
        <h3 className="truncate text-sm text-fg-muted">{field.label}</h3>
        {suspect ? <TriangleAlert className="size-3.5 text-warn" aria-hidden /> : field.thresholds && <StatusDot status={status} />}
      </header>
      <p className="suspect-dim mt-auto flex items-baseline gap-1.5 pt-3">
        <AnimatedNumber value={value} decimals={field.decimals} className={`num text-[1.75rem] leading-none font-normal ${suspect ? "line-through decoration-warn/60 decoration-1" : ""}`} />
        {field.unit && <span className="text-sm text-fg-subtle">{field.unit}</span>}
        {metric === "windMs" && reading?.windDeg != null && <WindArrow deg={reading.windDeg} />}
      </p>
      <p className={`mt-2 text-xs ${suspect ? "font-medium text-warn" : field.thresholds ? STATUS_TEXT_CLASS[status] : "text-fg-subtle"}`}>
        {label}
        {suspect && <span className="font-normal text-fg-subtle"> · node flagged this reading</span>}
      </p>
    </article>
  );
}

function WindArrow({ deg }: { deg: number }) {
  // The reading is where the wind comes FROM; the arrow points where it blows TO.
  return (
    <span className="ml-auto flex items-center gap-1 text-xs text-fg-muted" title={`From ${Math.round(deg)}°`}>
      <ArrowUp className="size-3.5 transition-transform duration-700" style={{ transform: `rotate(${deg + 180}deg)` }} aria-hidden />
      {COMPASS[sectorOf(deg)]}
    </span>
  );
}
