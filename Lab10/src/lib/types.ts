/** Every numeric channel a record can carry. `ts` and `flags` are handled separately. */
export const METRIC_KEYS = [
  "tempC",
  "humPct",
  "presHpa",
  "co2",
  "pm25",
  "windMs",
  "windDeg",
  "rainMm",
  "uvi",
  "rssi",
  "snr",
] as const;

export type MetricKey = (typeof METRIC_KEYS)[number];

export type MetricValues = Record<MetricKey, number | null>;

/** One published reading. `ts` is Unix seconds. Missing channels are null. */
export interface TelemetryRecord extends MetricValues {
  ts: number;
  flags: number;
}

/**
 * A point on a time series as served by /api/history.
 * `n` is how many raw records went into the point (1 for raw, 0 for a gap).
 * A point with n = 0 has every metric null so charts draw a break there.
 */
export interface SeriesPoint extends MetricValues {
  ts: number;
  flags: number;
  n: number;
}

export type RangePreset = "daily" | "weekly" | "monthly" | "custom";

export interface TimeRange {
  preset: RangePreset;
  /** Unix seconds, inclusive. */
  from: number;
  /** Unix seconds, inclusive. */
  to: number;
}

export type Status = "ok" | "warn" | "critical" | "unknown";
export type Severity = "info" | "warning" | "critical";
export type DataSource = "live" | "demo";

export interface NodeInfo {
  id: string;
  name: string;
  group: string;
  location: string;
}

export interface StationSettings {
  publishIntervalS: number;
  staleAfterS: number;
  demo: boolean;
  authEnabled: boolean;
}

export interface NodesResponse {
  nodes: NodeInfo[];
  settings: StationSettings;
  source: DataSource;
  serverTime: number;
}

export interface CurrentResponse {
  readings: Record<string, TelemetryRecord | null>;
  source: DataSource;
  serverTime: number;
}

export interface HistoryResponse {
  node: string;
  from: number;
  to: number;
  /** Bucket width in seconds; 0 means raw records with gap markers. */
  bucketS: number;
  points: SeriesPoint[];
  /** Raw records the bounded range query returned (before bucketing). */
  count: number;
  /** Server-measured duration of the database query, in ms. */
  queryMs: number;
  source: DataSource;
  serverTime: number;
}

export interface HealthResponse {
  node: string;
  source: DataSource;
  serverTime: number;
  current: { ok: boolean; status: number; ms: number; ts: number | null; error?: string };
  history: { ok: boolean; status: number; ms: number; count: number; latestTs: number | null; error?: string };
}

export interface ApiErrorBody {
  error: string;
  hint: string;
}
