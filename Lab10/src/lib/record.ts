import { METRIC_KEYS, type TelemetryRecord } from "@/lib/types";

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

/**
 * Turns one database object into a TelemetryRecord, tolerating missing or
 * string-typed fields. `fallbackTs` is the record's key when `ts` is absent.
 * Returns null when no usable timestamp exists.
 */
export function parseRecord(raw: unknown, fallbackTs?: number): TelemetryRecord | null {
  if (typeof raw !== "object" || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  let ts = num(obj.ts) ?? fallbackTs ?? null;
  if (ts === null) return null;
  if (ts > 1e12) ts = Math.floor(ts / 1000); // tolerate milliseconds
  const record = { ts: Math.floor(ts), flags: Math.trunc(num(obj.flags) ?? 0) } as TelemetryRecord;
  for (const key of METRIC_KEYS) record[key] = num(obj[key]);
  return record;
}

/** Parses the `{ "<ts>": {...}, ... }` object a history query returns, sorted by ts. */
export function parseHistory(raw: unknown): TelemetryRecord[] {
  if (typeof raw !== "object" || raw === null) return [];
  const out: TelemetryRecord[] = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const keyTs = Number(key);
    const r = parseRecord(value, Number.isFinite(keyTs) ? keyTs : undefined);
    if (r) out.push(r);
  }
  return out.sort((a, b) => a.ts - b.ts);
}
