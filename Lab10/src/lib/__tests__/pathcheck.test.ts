import { describe, expect, it } from "vitest";
import { evaluatePath, localise, type PathInput } from "@/lib/pathcheck";
import { rec } from "./helpers";

const NOW = 1_800_000_000;
const healthy = (currentTs: number): PathInput => ({
  now: NOW,
  staleAfterS: 180,
  publishIntervalS: 60,
  browserOnline: true,
  api: { ok: true, ms: 80, error: null },
  clockSkewS: 0,
  node: "node-01",
  latest: rec(currentTs, { rssi: -95, snr: 7 }),
  health: {
    node: "node-01",
    source: "live",
    serverTime: NOW,
    current: { ok: true, status: 200, ms: 50, ts: currentTs },
    history: { ok: true, status: 200, ms: 70, count: 60, latestTs: currentTs },
  },
});

describe("path check localisation", () => {
  it("passes every stage when data flows", () => {
    expect(localise(evaluatePath(healthy(NOW - 30))).stage).toBeNull();
    expect(evaluatePath(healthy(NOW - 30)).every((s) => s.status === "ok")).toBe(true);
  });

  it("blames the client when the browser is offline", () => {
    expect(localise(evaluatePath({ ...healthy(NOW), browserOnline: false })).stage).toBe("client");
  });

  it("blames storage when the database read fails", () => {
    const input = healthy(NOW);
    input.health = { ...input.health!, current: { ok: false, status: 401, ms: 0, ts: null, error: "denied" } };
    expect(localise(evaluatePath(input)).stage).toBe("storage");
  });

  it("points upstream of storage when data is stale", () => {
    const stages = evaluatePath(healthy(NOW - 600));
    expect(stages.find((s) => s.id === "backend")?.status).toBe("fail");
    expect(localise(stages).text).toMatch(/upstream of Storage/);
  });
});

describe("suspect flags in the device stage", () => {
  it("reports temperature (0x01) and CO₂ (0x08) suspect channels", () => {
    const input = healthy(NOW - 30);
    input.latest = { ...input.latest!, flags: 0x01 | 0x08 };
    const device = evaluatePath(input).find((s) => s.id === "device");
    expect(device?.status).toBe("warn");
    expect(device?.evidence.join(" ")).toMatch(/Temperature, CO₂/);
  });
});
