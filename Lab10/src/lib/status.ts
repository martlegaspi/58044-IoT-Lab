import type { FieldDef, Thresholds } from "@/config";
import type { Status } from "@/lib/types";

export function statusFor(value: number | null, thresholds: Thresholds | undefined): Status {
  if (value === null || !Number.isFinite(value)) return "unknown";
  if (!thresholds) return "ok";
  const { direction, warn, critical } = thresholds;
  if (direction === "above") {
    if (value >= critical) return "critical";
    if (value >= warn) return "warn";
    return "ok";
  }
  if (value <= critical) return "critical";
  if (value <= warn) return "warn";
  return "ok";
}

export const STATUS_LABEL: Record<Status, string> = {
  ok: "Normal",
  warn: "Warning",
  critical: "Critical",
  unknown: "No data",
};

/** Named band label (e.g. "Moderate") or the generic status label. */
export function describeValue(field: FieldDef, value: number | null): string {
  const status = statusFor(value, field.thresholds);
  if (value === null || !field.bands) return STATUS_LABEL[status];
  return field.bands.find((b) => value <= b.upTo)?.label ?? STATUS_LABEL[status];
}

export function isSuspect(flags: number, field: Pick<FieldDef, "flagBit">): boolean {
  return field.flagBit !== undefined && (flags & field.flagBit) !== 0;
}
