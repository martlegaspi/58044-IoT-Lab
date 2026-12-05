export interface Bin {
  x0: number;
  x1: number;
  count: number;
}

const NICE_STEPS = [1, 2, 2.5, 5, 10] as const;

/** Smallest "nice" width (1, 2, 2.5, 5 × 10^k) that is ≥ raw. */
export function niceWidth(raw: number): number {
  if (!(raw > 0)) return 1;
  const exp = Math.floor(Math.log10(raw));
  const base = 10 ** exp;
  for (const step of NICE_STEPS) {
    if (step * base >= raw - 1e-12) return step * base;
  }
  return 10 * base;
}

/**
 * Fixed-width histogram. Bins are aligned to multiples of the width so the
 * same reading always lands in the same bin regardless of the range.
 * The width grows to a nicer value when it would produce more than `maxBins`.
 * null / NaN / ±Infinity are ignored.
 */
export function histogram(values: ReadonlyArray<number | null>, binWidth: number, maxBins = 40): Bin[] {
  const finite = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (finite.length === 0) return [];
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const v of finite) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  let width = binWidth > 0 ? binWidth : 1;
  if ((max - min) / width + 1 > maxBins) width = niceWidth((max - min) / (maxBins - 1));

  const start = Math.floor(min / width + 1e-9) * width;
  const count = Math.max(1, Math.floor((max - start) / width + 1e-9) + 1);
  const bins: Bin[] = Array.from({ length: count }, (_, i) => ({
    x0: round(start + i * width),
    x1: round(start + (i + 1) * width),
    count: 0,
  }));
  for (const v of finite) {
    const i = Math.min(count - 1, Math.floor((v - start) / width + 1e-9));
    const bin = bins[i];
    if (bin) bin.count += 1;
  }
  return bins;
}

function round(x: number): number {
  return Math.round(x * 1e6) / 1e6;
}

/** Share (0–1) of all values that fall in the fullest bin. Near 1 suggests a stuck sensor. */
export function dominantShare(bins: readonly Bin[]): number {
  const total = bins.reduce((n, b) => n + b.count, 0);
  if (total === 0) return 0;
  return Math.max(...bins.map((b) => b.count)) / total;
}
