"use client";

import { RadioTower } from "lucide-react";
import { FIELDS } from "@/config";
import { StatusDot } from "@/components/ui/StatusDot";
import { formatValue } from "@/lib/format";
import { statusFor } from "@/lib/status";
import type { TelemetryRecord } from "@/lib/types";

/** Small link-quality summary that jumps to the LoRa link panel. */
export function LinkCard({ reading }: { reading: TelemetryRecord | null | undefined }) {
  const snr = reading?.snr ?? null;
  const rssi = reading?.rssi ?? null;
  return (
    <a href="#link" className="group flex min-h-[8.5rem] flex-col rounded-2xl border border-line bg-gradient-to-br from-ink-850 to-ink-900 p-4 transition-colors hover:border-line-strong">
      <span className="flex items-center justify-between text-sm text-fg-muted">
        LoRa link
        <RadioTower className="size-3.5 text-fg-subtle transition-colors group-hover:text-accent" aria-hidden />
      </span>
      <span className="mt-auto space-y-1.5 pt-3 text-sm">
        <span className="flex items-center justify-between">
          <span className="text-fg-subtle">RSSI</span>
          <span className="num flex items-center gap-1.5">{formatValue(rssi, FIELDS.rssi)} dBm <StatusDot status={statusFor(rssi, FIELDS.rssi.thresholds)} /></span>
        </span>
        <span className="flex items-center justify-between">
          <span className="text-fg-subtle">SNR</span>
          <span className="num flex items-center gap-1.5">{formatValue(snr, FIELDS.snr)} dB <StatusDot status={statusFor(snr, FIELDS.snr.thresholds)} /></span>
        </span>
      </span>
    </a>
  );
}
