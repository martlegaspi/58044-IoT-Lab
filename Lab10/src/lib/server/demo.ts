import "server-only";
import { FIELDS, FLAG_BITS } from "@/config";
import type { TelemetryRecord } from "@/lib/types";

/**
 * Demo data generator. Deterministic: the same node and timestamp always give
 * the same reading, so every request agrees with every other request without
 * any server state. Produces a day/night cycle, rain showers, PM2.5 episodes
 * that cross the alert threshold, short and long transmission gaps, and a few
 * deliberate faults (suspect channels, a stuck pressure sensor).
 * Everything served from here is labelled "Demo" in the UI.
 */

/** Local time used for the demo day/night cycle (hours from UTC). */
const DEMO_UTC_OFFSET_H = 8;
/** Gaps that end later than this before "now" are suppressed so the demo is not offline by accident. */
const RECENT_GAP_GRACE_S = 2 * 3600;
const HOUR = 3600;
const DAY = 86_400;

function hash(n: number): number {
  let x = Math.trunc(n) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function h2(a: number, b: number): number {
  return hash(Math.imul(a, 73856093) ^ Math.imul(Math.trunc(b), 19349663));
}

/** Smooth value noise in [-1, 1] with features about `periodS` apart. */
function noise(seed: number, t: number, periodS: number): number {
  const x = t / periodS;
  const k = Math.floor(x);
  const f = x - k;
  const s = f * f * (3 - 2 * f);
  const a = h2(seed, k) * 2 - 1;
  const b = h2(seed, k + 1) * 2 - 1;
  return a + (b - a) * s;
}

function gauss(x: number, mu: number, sigma: number): number {
  return Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function seedOf(node: string): number {
  let h = 2166136261;
  for (let i = 0; i < node.length; i++) h = Math.imul(h ^ node.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface DemoContext {
  node: string;
  /** Position in NODE_IDS; gives each station its own character. */
  index: number;
  intervalS: number;
  now: number;
}

/** True when the node did not get a packet through at `ts`. */
function isGap(ctx: DemoContext, seed: number, ts: number): boolean {
  const slot = Math.floor(ts / ctx.intervalS);
  if (h2(seed + 4, slot) < 0.01) return true; // single lost packet: too short to break a line
  const windows: Array<[number, number]> = [];
  const hour = Math.floor(ts / HOUR);
  for (const hr of [hour, hour - 1]) {
    if (h2(seed + 1, hr) < 0.02) {
      const start = hr * HOUR + h2(seed + 2, hr) * 1800;
      windows.push([start, start + 900 + h2(seed + 3, hr) * 3900]);
    }
  }
  const day = Math.floor(ts / DAY);
  for (const d of [day, day - 1]) {
    if (h2(seed + 5, d) < 0.06) {
      const start = d * DAY + h2(seed + 6, d) * DAY;
      windows.push([start, start + 4 * HOUR + h2(seed + 7, d) * 3 * HOUR]);
    }
  }
  return windows.some(([a, b]) => ts >= a && ts < b && b < ctx.now - RECENT_GAP_GRACE_S);
}

function round(v: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
}

function sample(ctx: DemoContext, seed: number, ts: number): TelemetryRecord {
  const localS = ts + DEMO_UTC_OFFSET_H * HOUR;
  const hod = (localS % DAY) / HOUR;
  const day = Math.floor(localS / DAY);
  const slot = Math.floor(ts / ctx.intervalS);
  const sun = Math.max(0, Math.sin((Math.PI * (hod - 6)) / 12));

  // Afternoon showers on roughly a third of days.
  const rainDay = h2(seed + 10, day) < 0.35;
  const rainStart = 13 + 3 * h2(seed + 11, day);
  const rainEnd = rainStart + 0.5 + 2 * h2(seed + 12, day);
  const raining = rainDay && hod >= rainStart && hod < rainEnd;
  const overcast = rainDay && hod >= rainStart - 1.5 && hod < rainEnd + 1;
  const cloud = overcast ? 0.35 : 0.82 + 0.18 * noise(seed + 13, ts, 2 * HOUR);

  const tempC =
    26 + ctx.index * 0.6 + 5 * Math.sin((2 * Math.PI * (hod - 9)) / 24) + 1.2 * noise(seed + 14, ts, 3 * HOUR) - (overcast ? 2.5 : 0);
  const humPct = clamp(78 - 2.6 * (tempC - 26) + 4 * noise(seed + 15, ts, 2 * HOUR) + (raining ? 16 : overcast ? 6 : 0), 35, 100);
  let presHpa = 1009 + 1.3 * Math.sin((4 * Math.PI * (hod - 10)) / 24) + 3 * noise(seed + 16, ts, 2 * DAY);
  const co2 = 425 + 35 * Math.max(0, -Math.sin((2 * Math.PI * (hod - 9)) / 24)) + 10 * noise(seed + 17, ts, HOUR);

  const traffic = gauss(hod, 7.5, 1.1) + 0.8 * gauss(hod, 18.5, 1.4);
  const episode = h2(seed + 18, day) < 0.55 ? 28 * gauss(hod, 8 + 12 * h2(seed + 19, day), 1.6) : 0;
  const pm25 = Math.max(1, (10 + 12 * traffic + 5 * noise(seed + 20, ts, HOUR) + 2.5 * noise(seed + 21, ts, 300) + episode) * (raining ? 0.6 : 1));

  const gust = h2(seed + 22, slot) < 0.04 ? 3 * h2(seed + 23, slot) : 0;
  const windMs = Math.max(0, 1.4 + 2.6 * sun + 1.2 * noise(seed + 24, ts, 1200) + (raining ? 3 : 0) + gust);
  const windDeg = (((60 + 120 * noise(seed + 25, ts, 4 * DAY) + 50 * noise(seed + 26, ts, 6 * HOUR) + 25 * noise(seed + 27, ts, 900)) % 360) + 360) % 360;

  const tips = raining ? Math.floor((0.2 + 2.5 * h2(seed + 28, slot)) * (ctx.intervalS / 60)) : 0;
  const rainMm = tips * 0.2;

  const uvi = 11 * sun ** 1.6 * cloud;


  const rssi = -92 - ctx.index * 6 + 4 * noise(seed + 32, ts, 900) - (raining ? 6 : 0);
  const snr = 8 - ctx.index * 2 + 2 * noise(seed + 33, ts, 900) - (raining ? 3 : 0);

  let flags = 0;
  let t = tempC;
  let c = co2;
  if (humPct >= 97) flags |= FLAG_BITS.humSuspect; // SCD40 condensation
  const recent = ts > ctx.now - 2 * HOUR;
  if (ctx.index === 1 && (recent || (h2(seed + 34, Math.floor(ts / HOUR)) < 0.04 && sun > 0.5))) {
    flags |= FLAG_BITS.tempSuspect; // radiation shield fault: reads hot
    t += 6;
  }
  if (ctx.index === 0 && (recent || h2(seed + 35, Math.floor(ts / HOUR)) < 0.03)) {
    flags |= FLAG_BITS.co2Suspect; // SCD40 self-calibration jump
    c += 380;
  }
  if (ctx.index === 2 && ts > ctx.now - 36 * HOUR) {
    flags |= FLAG_BITS.presSuspect; // stuck BMP180 → one tall histogram bar
    presHpa = 1009.3;
  }

  return {
    ts,
    flags,
    tempC: round(t, FIELDS.tempC.decimals),
    humPct: round(humPct, 1),
    presHpa: round(presHpa, FIELDS.presHpa.decimals),
    co2: round(c, 0),
    pm25: round(pm25, 1),
    windMs: round(windMs, 1),
    windDeg: round(windDeg, 0),
    rainMm: round(rainMm, 1),
    uvi: round(uvi, 1),
    rssi: round(rssi, 0),
    snr: round(snr, 1),
  };
}

/** Every reading in [from, to] that "arrived", clipped at `offlineSince` when the user simulates an outage. */
export function demoHistory(ctx: DemoContext, from: number, to: number, offlineSince: number | null): TelemetryRecord[] {
  const seed = seedOf(ctx.node);
  const end = Math.min(to, ctx.now, offlineSince ?? Number.POSITIVE_INFINITY);
  const out: TelemetryRecord[] = [];
  for (let ts = Math.ceil(from / ctx.intervalS) * ctx.intervalS; ts <= end; ts += ctx.intervalS) {
    if (!isGap(ctx, seed, ts)) out.push(sample(ctx, seed, ts));
  }
  return out;
}

/** The latest reading that arrived at or before now (or before the simulated outage). */
export function demoCurrent(ctx: DemoContext, offlineSince: number | null): TelemetryRecord | null {
  const seed = seedOf(ctx.node);
  const end = Math.min(ctx.now, offlineSince ?? Number.POSITIVE_INFINITY);
  const limit = end - DAY;
  for (let ts = Math.floor(end / ctx.intervalS) * ctx.intervalS; ts > limit; ts -= ctx.intervalS) {
    if (!isGap(ctx, seed, ts)) return sample(ctx, seed, ts);
  }
  return null;
}
