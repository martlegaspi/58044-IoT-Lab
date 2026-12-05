import type { FieldDef } from "@/config";

export function formatValue(value: number | null, field: Pick<FieldDef, "decimals">): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: field.decimals,
    maximumFractionDigits: field.decimals,
  });
}

export function withUnit(value: number | null, field: Pick<FieldDef, "decimals" | "unit">): string {
  const v = formatValue(value, field);
  return field.unit && v !== "—" ? `${v} ${field.unit}` : v;
}

/** "45 s ago", "3 min ago", "2 h 5 min ago", "4 d ago". */
export function formatAge(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s} s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h} h ${m % 60} min ago` : `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h`;
  return `${Math.round(seconds / 86400)} d`;
}

const dateTime = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
});
const timeOnly = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const dayOnly = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export function formatDateTime(ts: number): string {
  return dateTime.format(new Date(ts * 1000));
}

/** Axis tick: time of day for short spans, date for long spans. */
export function formatTick(ts: number, spanS: number): string {
  return spanS <= 2 * 86400 ? timeOnly.format(new Date(ts * 1000)) : dayOnly.format(new Date(ts * 1000));
}

export function formatDay(ts: number): string {
  return dayOnly.format(new Date(ts * 1000));
}

/** ISO-like local timestamp for CSV files. */
export function isoLocal(ts: number): string {
  const d = new Date(ts * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
