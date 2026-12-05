import { describe, expect, it } from "vitest";
import { FIELDS, FLAG_BITS } from "@/config";
import { bucketize } from "@/lib/series";
import { isSuspect } from "@/lib/status";
import { rec } from "./helpers";

describe("suspect flag bits", () => {
  it("maps each bit to exactly one channel", () => {
    expect(FLAG_BITS).toEqual({ tempSuspect: 0x01, humSuspect: 0x02, presSuspect: 0x04, co2Suspect: 0x08 });
    expect(FIELDS.tempC.flagBit).toBe(0x01);
    expect(FIELDS.co2.flagBit).toBe(0x08);
  });

  it("flags temperature and CO₂ independently", () => {
    expect(isSuspect(0x01, FIELDS.tempC)).toBe(true);
    expect(isSuspect(0x01, FIELDS.co2)).toBe(false);
    expect(isSuspect(0x08, FIELDS.co2)).toBe(true);
    expect(isSuspect(0x08, FIELDS.tempC)).toBe(false);
    expect(isSuspect(0x09, FIELDS.tempC) && isSuspect(0x09, FIELDS.co2)).toBe(true);
  });

  it("channels without a flag bit are never suspect", () => {
    expect(isSuspect(0xff, FIELDS.pm25)).toBe(false);
  });

  it("keeps the CO₂ bit through weekly/monthly bucketing", () => {
    const points = bucketize([rec(0, { flags: 0x08 }), rec(60)], 0, 899, 900);
    expect(isSuspect(points[0]!.flags, FIELDS.co2)).toBe(true);
  });
});
