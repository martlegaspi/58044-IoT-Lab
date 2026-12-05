import { describe, expect, it } from "vitest";
import { rec } from "./helpers";
import { effectiveRule, INITIAL_ALERT_STATE, ruleProblem, runSequence, stepAlert, type AlertRule } from "@/lib/alerts";

const PM: AlertRule = { direction: "above", trigger: 35, release: 30 };
const samples = (values: Array<number | null>) => values.map((value, i) => ({ at: i * 60, value }));

/** PM2.5 hovering around the trigger, the classic chattering input. */
const NOISY = [20, 33, 36, 34, 35.5, 34.2, 36.1, 34.9, 35, 33, 31, 29, 25];

describe("stepAlert hysteresis", () => {
  it("fires once when the value reaches the trigger", () => {
    const r = stepAlert(INITIAL_ALERT_STATE, 35, PM, 100);
    expect(r.transition).toEqual({ type: "fired", at: 100, value: 35 });
    expect(r.state).toEqual({ active: true, since: 100 });
  });

  it("stays silent while active and above release", () => {
    const active = { active: true, since: 0 };
    expect(stepAlert(active, 31, PM, 60).transition).toBeNull();
    expect(stepAlert(active, 50, PM, 60).transition).toBeNull();
  });

  it("releases only below the release threshold", () => {
    const active = { active: true, since: 0 };
    expect(stepAlert(active, 30, PM, 60).transition).toBeNull();
    expect(stepAlert(active, 29.9, PM, 60).transition?.type).toBe("released");
  });

  it("ignores missing data", () => {
    const active = { active: true, since: 0 };
    expect(stepAlert(active, null, PM, 60)).toEqual({ state: active, transition: null });
  });

  it("mirrors for 'below' rules (e.g. a low reading)", () => {
    const bat: AlertRule = { direction: "below", trigger: 3.4, release: 3.55 };
    const r = runSequence(samples([3.7, 3.4, 3.45, 3.38, 3.5, 3.56, 3.6]), bat);
    expect(r.transitions.map((t) => t.type)).toEqual(["fired", "released"]);
  });
});

describe("separation between trigger and release", () => {
  it("fires exactly once for a noisy excursion when release < trigger", () => {
    const r = runSequence(samples(NOISY), PM);
    expect(r.fired).toBe(1);
    expect(r.released).toBe(1);
  });

  it("fires repeatedly for the same excursion when release = trigger", () => {
    const r = runSequence(samples(NOISY), effectiveRule(PM, true));
    // 36 fire, 34 release, 35.5 fire, 34.2 release, 36.1 fire, 34.9 release, 35 fire, 33 release
    expect(r.fired).toBe(4);
    expect(r.released).toBe(4);
  });

  it("effectiveRule only changes release", () => {
    expect(effectiveRule(PM, true)).toEqual({ direction: "above", trigger: 35, release: 35 });
    expect(effectiveRule(PM, false)).toEqual(PM);
  });

  it("node-offline age alert fires once while the age keeps growing", () => {
    const offline: AlertRule = { direction: "above", trigger: 180, release: 90 };
    const ages = [10, 70, 130, 190, 250, 310, 370, 20];
    const r = runSequence(samples(ages), offline);
    expect(r.transitions.map((t) => t.type)).toEqual(["fired", "released"]);
  });
});

describe("ruleProblem", () => {
  it("accepts valid rules including release = trigger", () => {
    expect(ruleProblem(PM)).toBeNull();
    expect(ruleProblem({ ...PM, release: 35 })).toBeNull();
  });
  it("rejects release on the wrong side of the trigger", () => {
    expect(ruleProblem({ ...PM, release: 40 })).toMatch(/below/);
    expect(ruleProblem({ direction: "below", trigger: 3.4, release: 3.2 })).toMatch(/above/);
  });
});

describe("replaySamples", () => {
  it("turns a history gap into a rising age that fires the offline alert once", async () => {
    const { replaySamples } = await import("@/lib/replay");
    const { ALERTS } = await import("@/config");
    const offline = ALERTS.find((a) => a.id === "node-offline")!;
    const pts = [0, 60, 120, 900, 960].map((ts) => ({ ...rec(ts), n: 1 }));
    const samples = replaySamples(offline, pts, 0, 960, 60);
    expect(samples.find((s) => s.at === 840)?.value).toBe(720);
    const r = runSequence(samples, offline);
    expect(r.transitions.map((t) => t.type)).toEqual(["fired", "released"]);
  });
});
