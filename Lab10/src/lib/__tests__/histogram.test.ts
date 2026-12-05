import { describe, expect, it } from "vitest";
import { dominantShare, histogram, niceWidth } from "@/lib/histogram";

describe("histogram", () => {
  it("bins values into aligned fixed-width bins", () => {
    const bins = histogram([0.1, 0.4, 0.6, 1.2, 1.9], 0.5);
    expect(bins.map((b) => [b.x0, b.count])).toEqual([
      [0, 2],
      [0.5, 1],
      [1, 1],
      [1.5, 1],
    ]);
  });

  it("puts a value on a bin edge in the upper bin", () => {
    const bins = histogram([1, 2], 1);
    expect(bins.map((b) => [b.x0, b.count])).toEqual([
      [1, 1],
      [2, 1],
    ]);
  });

  it("ignores null, NaN and Infinity", () => {
    const bins = histogram([null, Number.NaN, Number.POSITIVE_INFINITY, 3], 1);
    expect(bins).toEqual([{ x0: 3, x1: 4, count: 1 }]);
  });

  it("returns no bins for no values", () => {
    expect(histogram([], 1)).toEqual([]);
    expect(histogram([null, null], 1)).toEqual([]);
  });

  it("puts a stuck sensor in one tall bar", () => {
    const bins = histogram(new Array(500).fill(1009.3), 0.5);
    expect(bins).toHaveLength(1);
    expect(bins[0]?.count).toBe(500);
    expect(dominantShare(bins)).toBe(1);
  });

  it("widens bins to a nice width when there would be too many", () => {
    const bins = histogram([0, 1000], 1, 40);
    expect(bins.length).toBeLessThanOrEqual(40);
    expect(bins.reduce((n, b) => n + b.count, 0)).toBe(2);
    expect(niceWidth(1000 / 39)).toBe(bins[0]!.x1 - bins[0]!.x0);
  });

  it("handles negative values (RSSI)", () => {
    const bins = histogram([-101, -99, -95], 2);
    expect(bins[0]?.x0).toBe(-102);
    expect(bins.reduce((n, b) => n + b.count, 0)).toBe(3);
  });

  it("keeps the total count equal to the number of finite inputs", () => {
    const values = Array.from({ length: 1000 }, (_, i) => Math.sin(i) * 50);
    const bins = histogram(values, 2);
    expect(bins.reduce((n, b) => n + b.count, 0)).toBe(1000);
  });
});

describe("niceWidth", () => {
  it("rounds up to 1, 2, 2.5 or 5 × 10^k", () => {
    expect(niceWidth(0.7)).toBe(1);
    expect(niceWidth(1.3)).toBe(2);
    expect(niceWidth(2.2)).toBe(2.5);
    expect(niceWidth(3)).toBe(5);
    expect(niceWidth(26)).toBe(50);
  });
});

describe("dominantShare", () => {
  it("is 0 for empty input", () => {
    expect(dominantShare([])).toBe(0);
  });
});
