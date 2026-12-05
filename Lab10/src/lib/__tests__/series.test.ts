import { describe, expect, it } from "vitest";
import { bucketize, dailyTotals, gapCount, gapSpans, insertGaps } from "@/lib/series";
import { rec } from "./helpers";

describe("insertGaps (raw view)", () => {
  it("keeps contiguous records without inserting breaks", () => {
    const points = insertGaps([rec(0, { pm25: 1 }), rec(60, { pm25: 2 }), rec(120, { pm25: 3 })], 150);
    expect(points.map((p) => p.pm25)).toEqual([1, 2, 3]);
    expect(gapCount(points)).toBe(0);
  });

  it("inserts one null point inside a gap longer than the threshold", () => {
    const points = insertGaps([rec(0, { pm25: 1 }), rec(60, { pm25: 2 }), rec(1000, { pm25: 3 })], 150);
    expect(points).toHaveLength(4);
    const gap = points[2];
    expect(gap?.n).toBe(0);
    expect(gap?.pm25).toBeNull();
    expect(gap?.ts).toBeGreaterThan(60);
    expect(gap?.ts).toBeLessThan(1000);
  });

  it("sorts unsorted input before detecting gaps", () => {
    const points = insertGaps([rec(120, { pm25: 3 }), rec(0, { pm25: 1 }), rec(60, { pm25: 2 })], 150);
    expect(points.map((p) => p.ts)).toEqual([0, 60, 120]);
  });

  it("returns an empty list for no records", () => {
    expect(insertGaps([], 150)).toEqual([]);
  });
});

describe("bucketize (weekly/monthly view)", () => {
  it("averages records into aligned buckets", () => {
    const points = bucketize([rec(0, { tempC: 10 }), rec(60, { tempC: 20 }), rec(900, { tempC: 30 })], 0, 1799, 900);
    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ ts: 0, tempC: 15, n: 2 });
    expect(points[1]).toMatchObject({ ts: 900, tempC: 30, n: 1 });
  });

  it("emits a null gap bucket where no data arrived, so the line breaks", () => {
    const points = bucketize([rec(0, { tempC: 10 }), rec(2700, { tempC: 12 })], 0, 2700, 900);
    expect(points.map((p) => p.tempC)).toEqual([10, null, null, 12]);
    expect(points.map((p) => p.n)).toEqual([1, 0, 0, 1]);
    expect(gapCount(points)).toBe(2);
  });

  it("covers the whole range even when all data is missing", () => {
    const points = bucketize([], 0, 3599, 900);
    expect(points).toHaveLength(4);
    expect(points.every((p) => p.n === 0 && p.pm25 === null)).toBe(true);
  });

  it("sums rain instead of averaging it", () => {
    const points = bucketize([rec(0, { rainMm: 0.2 }), rec(60, { rainMm: 0.4 }), rec(120, { rainMm: 0 })], 0, 899, 900);
    expect(points[0]?.rainMm).toBeCloseTo(0.6);
  });

  it("uses a circular mean for wind direction (350° and 10° → 0°, not 180°)", () => {
    const points = bucketize([rec(0, { windDeg: 350 }), rec(60, { windDeg: 10 })], 0, 899, 900);
    const deg = points[0]?.windDeg ?? -1;
    expect(Math.min(deg, 360 - deg)).toBeLessThan(1e-6);
  });

  it("ignores null channels but still counts the record", () => {
    const points = bucketize([rec(0, { tempC: 10, pm25: null }), rec(60, { tempC: 20, pm25: 5 })], 0, 899, 900);
    expect(points[0]).toMatchObject({ tempC: 15, pm25: 5, n: 2 });
  });

  it("ORs suspect flags across the bucket", () => {
    const points = bucketize([rec(0, { flags: 0x01 }), rec(60, { flags: 0x04 })], 0, 899, 900);
    expect(points[0]?.flags).toBe(0x05);
  });

  it("drops records outside the range", () => {
    const points = bucketize([rec(-10, { tempC: 99 }), rec(10, { tempC: 1 }), rec(5000, { tempC: 99 })], 0, 899, 900);
    expect(points).toHaveLength(1);
    expect(points[0]?.tempC).toBe(1);
  });

  it("rejects a non-positive bucket width", () => {
    expect(() => bucketize([], 0, 10, 0)).toThrow();
  });
});

describe("dailyTotals", () => {
  it("adds rain per local day and keeps days with no data as null", () => {
    const base = new Date(2026, 0, 10, 6).getTime() / 1000;
    const totals = dailyTotals(
      [rec(base, { rainMm: 1 }), rec(base + 3600, { rainMm: 0.5 }), rec(base + 86_400, { rainMm: null })].map((r) => ({ ...r, n: 1 })),
      "rainMm",
    );
    expect(totals.map((t) => t.total)).toEqual([1.5, null]);
  });
});

describe("gapSpans", () => {
  it("spans from the last point before a gap to the first point after it", () => {
    const points = bucketize([rec(0, { tempC: 1 }), rec(2700, { tempC: 2 })], 0, 2700, 900);
    expect(gapSpans(points)).toEqual([[0, 2700]]);
  });
  it("returns nothing for continuous data", () => {
    expect(gapSpans(insertGaps([rec(0), rec(60)], 150))).toEqual([]);
  });
});
