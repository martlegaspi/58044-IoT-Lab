import type { SeriesPoint } from "@/lib/types";

export const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

export interface RoseSector {
  dir: (typeof COMPASS)[number];
  meanSpeed: number | null;
  count: number;
}

/** Index 0–7 of the 45° sector centred on N, NE, … */
export function sectorOf(deg: number): number {
  return Math.floor((((deg % 360) + 360 + 22.5) % 360) / 45);
}

/** Mean wind speed per 8 compass directions. */
export function windRose(points: readonly SeriesPoint[]): RoseSector[] {
  const sums = new Array<number>(8).fill(0);
  const counts = new Array<number>(8).fill(0);
  for (const p of points) {
    if (p.windDeg === null || p.windMs === null) continue;
    const i = sectorOf(p.windDeg);
    sums[i] = (sums[i] ?? 0) + p.windMs;
    counts[i] = (counts[i] ?? 0) + 1;
  }
  return COMPASS.map((dir, i) => {
    const c = counts[i] ?? 0;
    return { dir, count: c, meanSpeed: c ? (sums[i] ?? 0) / c : null };
  });
}
