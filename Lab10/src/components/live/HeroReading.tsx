"use client";

import { FIELDS, HERO_METRIC } from "@/config";
import { AgeReadout } from "@/components/live/AgeReadout";
import { AnimatedNumber } from "@/components/live/AnimatedNumber";
import { InfoTip } from "@/components/ui/InfoTip";
import { StatusDot, STATUS_TEXT_CLASS } from "@/components/ui/StatusDot";
import { describeValue, STATUS_LABEL, statusFor } from "@/lib/status";
import type { TelemetryRecord } from "@/lib/types";

const GLOW = { ok: "var(--color-ok)", warn: "var(--color-warn)", critical: "var(--color-crit)", unknown: "transparent" } as const;

/** The single most important value, drawn as the largest element on the page. */
export function HeroReading({ reading, nodeId, demo }: { reading: TelemetryRecord | null | undefined; nodeId: string; demo: boolean }) {
  const field = FIELDS[HERO_METRIC];
  const value = reading ? reading[HERO_METRIC] : null;
  const status = statusFor(value, field.thresholds);
  const t = field.thresholds;
  const scaleMax = t ? t.critical * 1.5 : 100;
  const pos = value === null ? null : Math.min(100, (value / scaleMax) * 100);

  return (
    <section aria-labelledby="hero-label" className="relative flex h-full min-h-[22rem] flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-ink-900 p-5 sm:p-6">
      <div aria-hidden className="pointer-events-none absolute -top-24 -left-16 size-80 rounded-full opacity-[0.13] blur-3xl transition-colors duration-700" style={{ background: GLOW[status] }} />

      <header className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-1">
          <h2 id="hero-label" className="text-[15px] font-medium">
            {field.label} <span className="font-normal text-fg-subtle">fine particles</span>
          </h2>
          <InfoTip label="About PM2.5">
            {field.help} Bands follow the US EPA PM2.5 breakpoints. Warning from {t?.warn} {field.unit}, critical from {t?.critical} {field.unit}.
          </InfoTip>
        </div>
        <AgeReadout nodeId={nodeId} />
      </header>

      <div className="relative mt-auto pt-8">
        <p className="flex items-baseline gap-3">
          <AnimatedNumber value={value} decimals={field.decimals} className="text-[clamp(5rem,17vw,9.5rem)] leading-[0.85] font-light tracking-[-0.045em] tabular-nums" />
          <span className="text-xl text-fg-muted">{field.unit}</span>
        </p>
        <p className={`mt-4 flex items-center gap-2 text-lg font-medium ${STATUS_TEXT_CLASS[status]}`}>
          <StatusDot status={status} className="size-2.5" />
          {describeValue(field, value)}
          {status !== "unknown" && <span className="text-sm font-normal text-fg-subtle">· {STATUS_LABEL[status]}</span>}
        </p>
      </div>

      {t && (
        <div className="relative mt-7" aria-hidden>
          <div className="flex h-1.5 overflow-hidden rounded-full">
            <span className="bg-ok/70" style={{ width: `${(t.warn / scaleMax) * 100}%` }} />
            <span className="bg-warn/70" style={{ width: `${((t.critical - t.warn) / scaleMax) * 100}%` }} />
            <span className="flex-1 bg-crit/70" />
          </div>
          {pos !== null && (
            <span className="absolute -top-1 size-3.5 -translate-x-1/2 rounded-full border-2 border-ink-900 bg-fg transition-[left] duration-700"
              style={{ left: `${pos}%` }} />
          )}
          <div className="num relative mt-2 h-4 text-[11px] text-fg-subtle">
            <span className="absolute left-0">0</span>
            <span className="absolute -translate-x-1/2" style={{ left: `${(t.warn / scaleMax) * 100}%` }}>{t.warn}</span>
            <span className="absolute -translate-x-1/2" style={{ left: `${(t.critical / scaleMax) * 100}%` }}>{t.critical}</span>
          </div>
        </div>
      )}

      {demo && (
        <p className="relative mt-4 text-xs text-warn">Demo data: generated on the server, not measured by a sensor.</p>
      )}
    </section>
  );
}
