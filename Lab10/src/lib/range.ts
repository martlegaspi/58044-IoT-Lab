import type { RangePreset, TimeRange } from "@/lib/types";

const DAY = 86_400;

export const PRESET_LABEL: Record<RangePreset, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  custom: "Custom",
};

export const PRESET_SPAN_S: Record<Exclude<RangePreset, "custom">, number> = {
  daily: DAY,
  weekly: 7 * DAY,
  monthly: 30 * DAY,
};

/** Rolling window ending now. */
export function presetRange(preset: Exclude<RangePreset, "custom">, now: number): TimeRange {
  return { preset, from: now - PRESET_SPAN_S[preset], to: now };
}

/** Raw up to 2 days, 15-min averages up to 10 days, hourly to 45 days, 3-hourly beyond. */
export function bucketFor(spanS: number): number {
  if (spanS <= 2 * DAY) return 0;
  if (spanS <= 10 * DAY) return 900;
  if (spanS <= 45 * DAY) return 3600;
  return 3 * 3600;
}

export function describeBucket(bucketS: number): string {
  if (bucketS === 0) return "every reading";
  if (bucketS < 3600) return `${bucketS / 60}-min averages`;
  return bucketS === 3600 ? "hourly averages" : `${bucketS / 3600}-hour averages`;
}

/** yyyy-mm-dd for <input type="date"> in local time. */
export function toDateInput(ts: number): string {
  const d = new Date(ts * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Local midnight (start) or 23:59:59 (end) of a yyyy-mm-dd string. */
export function fromDateInput(value: string, edge: "start" | "end"): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const start = Math.floor(d.getTime() / 1000);
  return edge === "start" ? start : start + DAY - 1;
}
