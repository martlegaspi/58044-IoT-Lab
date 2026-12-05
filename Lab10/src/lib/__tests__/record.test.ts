import { describe, expect, it } from "vitest";
import { parseHistory, parseRecord } from "@/lib/record";

describe("parseRecord", () => {
  it("reads numbers and string numbers, leaving missing channels null", () => {
    const r = parseRecord({ ts: 1700000000, tempC: "24.5", pm25: 12, flags: 2 });
    expect(r).toMatchObject({ ts: 1700000000, tempC: 24.5, pm25: 12, flags: 2, co2: null });
  });
  it("falls back to the key for ts and converts milliseconds", () => {
    expect(parseRecord({ tempC: 1 }, 1700000000)?.ts).toBe(1700000000);
    expect(parseRecord({ ts: 1700000000123 })?.ts).toBe(1700000000);
  });
  it("rejects records without any timestamp", () => {
    expect(parseRecord({ tempC: 1 })).toBeNull();
    expect(parseRecord(null)).toBeNull();
  });
});

describe("parseHistory", () => {
  it("sorts the keyed object by ts and tolerates null", () => {
    const out = parseHistory({ "1700000120": { tempC: 2 }, "1700000060": { tempC: 1 } });
    expect(out.map((r) => r.tempC)).toEqual([1, 2]);
    expect(parseHistory(null)).toEqual([]);
  });
});
