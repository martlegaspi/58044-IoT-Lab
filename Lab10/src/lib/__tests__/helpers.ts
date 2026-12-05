import { emptyValues } from "@/lib/series";
import type { TelemetryRecord } from "@/lib/types";

export function rec(ts: number, values: Partial<TelemetryRecord> = {}): TelemetryRecord {
  return { ts, flags: 0, ...emptyValues(), ...values };
}
