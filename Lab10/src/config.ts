/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  Central configuration. Everything group-specific lives in this file.
 *  Edit thresholds here after you have looked at readings your node actually
 *  produced (Alerts page → "Observed in the last 7 days" helps with that).
 * ─────────────────────────────────────────────────────────────────────────────
 */
import type { MetricKey, NodeInfo, Severity } from "@/lib/types";

/* ───────────────────────────── Fields ───────────────────────────── */

export type Aggregation = "mean" | "sum" | "circular";

export interface Thresholds {
  /** "above": higher is worse. "below": lower is worse. */
  direction: "above" | "below";
  warn: number;
  critical: number;
}

export interface FieldDef {
  key: MetricKey;
  label: string;
  unit: string;
  decimals: number;
  /** How readings combine into a weekly/monthly bucket. */
  agg: Aggregation;
  thresholds?: Thresholds;
  /** Bit in `flags` that marks this channel suspect. */
  flagBit?: number;
  /** Histogram bin width in the field's unit. */
  binWidth: number;
  /** One line shown in tooltips/help. */
  help: string;
  /** Short context under the live value when the field has no thresholds. */
  caption?: string;
  /** Optional named bands for a readable status label (upper bounds, ascending). */
  bands?: ReadonlyArray<{ upTo: number; label: string }>;
}

export const FLAG_BITS = {
  tempSuspect: 0x01,
  humSuspect: 0x02,
  presSuspect: 0x04,
  co2Suspect: 0x08,
} as const;

export const FIELDS: Record<MetricKey, FieldDef> = {
  tempC: {
    key: "tempC", label: "Temperature", unit: "°C", decimals: 1, agg: "mean", binWidth: 0.5,
    thresholds: { direction: "above", warn: 35, critical: 40 }, flagBit: FLAG_BITS.tempSuspect,
    help: "Air temperature from the SCD40.",
  },
  humPct: {
    key: "humPct", label: "Humidity", unit: "%", decimals: 0, agg: "mean", binWidth: 2,
    flagBit: FLAG_BITS.humSuspect, caption: "Relative",
    help: "Relative humidity from the SCD40.",
  },
  presHpa: {
    key: "presHpa", label: "Pressure", unit: "hPa", decimals: 1, agg: "mean", binWidth: 0.5,
    flagBit: FLAG_BITS.presSuspect, caption: "Station level",
    help: "Station pressure from the BMP180 (not corrected to sea level).",
  },
  co2: {
    key: "co2", label: "CO₂", unit: "ppm", decimals: 0, agg: "mean", binWidth: 10,
    thresholds: { direction: "above", warn: 1000, critical: 2000 }, flagBit: FLAG_BITS.co2Suspect,
    help: "CO₂ from the SCD40. Outdoor air is normally about 420 ppm.",
  },
  pm25: {
    key: "pm25", label: "PM2.5", unit: "µg/m³", decimals: 1, agg: "mean", binWidth: 2,
    thresholds: { direction: "above", warn: 35, critical: 55 },
    help: "Fine particulate matter from the GP2Y1014AU0F (optical, uncalibrated).",
    bands: [
      { upTo: 9, label: "Good" },
      { upTo: 35.4, label: "Moderate" },
      { upTo: 55.4, label: "Unhealthy for sensitive groups" },
      { upTo: 125.4, label: "Unhealthy" },
      { upTo: 225.4, label: "Very unhealthy" },
      { upTo: Number.POSITIVE_INFINITY, label: "Hazardous" },
    ],
  },
  windMs: {
    key: "windMs", label: "Wind speed", unit: "m/s", decimals: 1, agg: "mean", binWidth: 0.5,
    thresholds: { direction: "above", warn: 10.8, critical: 17.2 },
    help: "Wind speed from the LM393 anemometer module.",
  },
  windDeg: {
    key: "windDeg", label: "Wind direction", unit: "°", decimals: 0, agg: "circular", binWidth: 22.5, caption: "From",
    help: "Direction the wind blows from, AS5600 encoder (0° = north).",
  },
  rainMm: {
    key: "rainMm", label: "Rain", unit: "mm", decimals: 1, agg: "sum", binWidth: 0.1, caption: "Last interval",
    help: "Rain in this publish interval from the hall-effect tipping bucket.",
  },
  uvi: {
    key: "uvi", label: "UV index", unit: "", decimals: 1, agg: "mean", binWidth: 0.5,
    thresholds: { direction: "above", warn: 6, critical: 8 },
    help: "UV index from the LTR390.",
    bands: [
      { upTo: 2.9, label: "Low" },
      { upTo: 5.9, label: "Moderate" },
      { upTo: 7.9, label: "High" },
      { upTo: 10.9, label: "Very high" },
      { upTo: Number.POSITIVE_INFINITY, label: "Extreme" },
    ],
  },
  rssi: {
    key: "rssi", label: "RSSI", unit: "dBm", decimals: 0, agg: "mean", binWidth: 2,
    thresholds: { direction: "below", warn: -110, critical: -120 },
    help: "LoRa received signal strength at the gateway.",
  },
  snr: {
    key: "snr", label: "SNR", unit: "dB", decimals: 1, agg: "mean", binWidth: 1,
    thresholds: { direction: "below", warn: 0, critical: -7.5 },
    help: "LoRa signal-to-noise ratio at the gateway.",
  },
};

/** The single most important value — drawn as the largest element on the live view. */
export const HERO_METRIC: MetricKey = "pm25";

/** Compact cards on the live view, in order. */
export const LIVE_METRICS: readonly MetricKey[] = [
  "tempC", "humPct", "presHpa", "co2", "windMs", "rainMm", "uvi",
];

/** Channels the history chart can plot. */
export const HISTORY_METRICS: readonly MetricKey[] = [
  "pm25", "tempC", "humPct", "presHpa", "co2", "windMs", "rainMm", "uvi", "rssi", "snr",
];

/* ───────────────────────────── Nodes ───────────────────────────── */

/**
 * Display metadata for node ids. Which nodes exist is decided by the NODE_IDS
 * env variable; ids missing here still work with a generic label.
 */
export const NODES: readonly NodeInfo[] = [
  { id: "node-01", name: "Station 01", group: "Group 1", location: "Engineering rooftop" },
  { id: "node-02", name: "Station 02", group: "Group 2", location: "Library garden" },
  { id: "node-03", name: "Station 03", group: "Group 3", location: "Parking canopy" },
];

/* ───────────────────────────── Timing ───────────────────────────── */

export const DEFAULT_PUBLISH_INTERVAL_S = 60;
/** 3 missed publish cycles at 60 s. Override with STALE_AFTER_S. */
export const DEFAULT_STALE_AFTER_S = 180;
export const MISSED_CYCLES_FOR_STALE = 3;
/** How often the client asks for the current reading. */
export const REFRESH_INTERVAL_MS = 10_000;
/** A gap longer than this many publish intervals is drawn as a break on raw charts. */
export const GAP_FACTOR = 2.5;
/** Longest range a single history query may span. */
export const MAX_RANGE_DAYS = 92;

/* ───────────────────────────── Alerts ───────────────────────────── */

export type AlertSource = { kind: "metric"; metric: MetricKey } | { kind: "age" };

export interface AlertDef {
  id: string;
  name: string;
  source: AlertSource;
  /** "above": fires when value ≥ trigger, releases when value < release. "below" mirrors it. */
  direction: "above" | "below";
  trigger: number;
  release: number;
  severity: Severity;
  /** Who is told, by name. */
  recipient: string;
  /** What that person should do — makes the alert actionable. */
  action: string;
  /** Where the alert links to. */
  route: string;
  routeLabel: string;
}

/** PLACEHOLDER thresholds — replace with values derived from your own node's readings. */
export const ALERTS: readonly AlertDef[] = [
  {
    id: "pm25-high",
    name: "High PM2.5",
    source: { kind: "metric", metric: "pm25" },
    direction: "above",
    trigger: 35,
    release: 30,
    severity: "warning",
    recipient: "Group lead (replace with a real name)",
    action: "Look for a local source (smoke, construction, traffic). If the histogram shows one tall bar, suspect the sensor instead.",
    route: "/?metric=pm25#history",
    routeLabel: "PM2.5 history",
  },
  {
    id: "node-offline",
    name: "Node offline",
    source: { kind: "age" },
    direction: "above",
    trigger: 180,
    release: 90,
    severity: "critical",
    recipient: "Hardware lead (replace with a real name)",
    action: "Open Path check and work from Device to Client to find the single stage that failed.",
    route: "/path-check",
    routeLabel: "Path check",
  },
];

/* ─────────────────────────── Visualizations ─────────────────────────── */

/**
 * true  → every group sees only STANDARD_VISUALIZATIONS (one standard format).
 * false → each group's own plug-ins are offered next to the built-ins.
 */
export const LOCK_VISUALIZATION = false;

/** The standard set used when LOCK_VISUALIZATION is true. */
export const STANDARD_VISUALIZATIONS: readonly string[] = ["line", "histogram", "wind-rose", "rain-totals"];

/* ───────────────────────────── About ───────────────────────────── */

export const APP_INFO = {
  name: "Unified Weather Station",
  course: "Internet of Things — Lab 10 & Final Project",
  version: "1.0.0",
} as const;
