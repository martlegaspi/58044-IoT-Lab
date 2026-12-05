import { FIELDS } from "@/config";
import { statusFor } from "@/lib/status";
import type { HealthResponse, TelemetryRecord } from "@/lib/types";

export type StageId = "device" | "transport" | "backend" | "storage" | "client";
export type StageStatus = "ok" | "warn" | "fail" | "unknown";

export interface StageResult {
  id: StageId;
  name: string;
  role: string;
  status: StageStatus;
  evidence: string[];
  /** A check that does not depend on this app — the lab's "independent check". */
  check: string;
  expected: string;
}

export interface PathInput {
  now: number;
  staleAfterS: number;
  publishIntervalS: number;
  browserOnline: boolean;
  /** Result of the browser calling /api/health. */
  api: { ok: boolean; ms: number | null; error: string | null };
  /** Browser clock minus server clock, seconds. */
  clockSkewS: number | null;
  health: HealthResponse | null;
  latest: TelemetryRecord | null;
  node: string;
}

export interface PathVerdict {
  stage: StageId | null;
  text: string;
}

export const STAGE_ORDER: readonly StageId[] = ["device", "transport", "backend", "storage", "client"];

const COPY: Record<StageId, { name: string; role: string; check: (node: string) => string; expected: string }> = {
  device: {
    name: "Device",
    role: "ESP32-C3 and its sensors",
    check: () => "Open the serial monitor (115200 baud) on the node and watch one publish cycle.",
    expected: "A complete reading prints every publish interval with no sensor read errors.",
  },
  transport: {
    name: "Transport",
    role: "SX1276 LoRa link and gateway uplink",
    check: () => "Watch the gateway's packet log (or a second LoRa receiver) while the node transmits.",
    expected: "One packet per interval with RSSI above −110 dBm and SNR above 0 dB.",
  },
  backend: {
    name: "Backend",
    role: "The gateway/function that writes readings to the database",
    check: () => "Read the ingest logs (gateway script or Cloud Function) for the latest write.",
    expected: "A write to both current and history for every packet received.",
  },
  storage: {
    name: "Storage",
    role: "Firebase Realtime Database",
    check: (node) => `Firebase console → Realtime Database → devices/${node}/current: compare its ts with now.`,
    expected: "ts is within the stale limit and matches the newest key under history.",
  },
  client: {
    name: "Client",
    role: "This app's server routes and your browser",
    check: () => "Open /api/current in a new tab (or DevTools → Network) and compare with what the page shows.",
    expected: "HTTP 200 and the same ts/values as the dashboard.",
  },
};

function stage(id: StageId, node: string, status: StageStatus, evidence: string[]): StageResult {
  const c = COPY[id];
  return { id, name: c.name, role: c.role, status, evidence, check: c.check(node), expected: c.expected };
}

/** Evaluates all five stages from what this app can observe. */
export function evaluatePath(input: PathInput): StageResult[] {
  const { health, latest, now, staleAfterS, publishIntervalS, node } = input;

  // Client
  const clientEv: string[] = [];
  let client: StageStatus = "ok";
  if (!input.browserOnline) {
    client = "fail";
    clientEv.push("The browser reports it is offline.");
  }
  if (!input.api.ok) {
    client = "fail";
    clientEv.push(`The app's server route failed: ${input.api.error ?? "no response"}.`);
  } else if (input.api.ms !== null) {
    clientEv.push(`Server route answered in ${input.api.ms} ms.`);
  }
  if (input.clockSkewS !== null && Math.abs(input.clockSkewS) > 30) {
    if (client === "ok") client = "warn";
    clientEv.push(`This device's clock is ${Math.round(input.clockSkewS)} s off the server; ages may look wrong.`);
  }

  // Storage
  const storageEv: string[] = [];
  let storage: StageStatus = "unknown";
  if (client !== "fail" && health) {
    if (!health.current.ok || !health.history.ok) {
      storage = "fail";
      if (!health.current.ok) storageEv.push(`Reading current failed: ${health.current.error ?? `HTTP ${health.current.status}`}`);
      if (!health.history.ok) storageEv.push(`Reading history failed: ${health.history.error ?? `HTTP ${health.history.status}`}`);
    } else {
      const slow = Math.max(health.current.ms, health.history.ms);
      storage = slow > 2000 ? "warn" : "ok";
      storageEv.push(`Database read in ${health.current.ms} ms (current) and ${health.history.ms} ms (last hour).`);
    }
  }

  // Backend (are writes still arriving?)
  const backendEv: string[] = [];
  let backend: StageStatus = "unknown";
  if (storage === "ok" || storage === "warn") {
    const curTs = health?.current.ts ?? null;
    if (curTs === null) {
      backend = "fail";
      backendEv.push("There is no current record for this node.");
    } else {
      const age = now - curTs;
      backend = age > staleAfterS ? "fail" : "ok";
      backendEv.push(`Latest write is ${Math.max(0, Math.round(age))} s old (stale after ${staleAfterS} s).`);
      const latestHist = health?.history.latestTs ?? null;
      if (latestHist !== null && Math.abs(latestHist - curTs) > 2 * publishIntervalS) {
        if (backend === "ok") backend = "warn";
        backendEv.push("current and history disagree: one of the two writes is failing.");
      }
    }
  }

  // Transport (link quality and packet completeness)
  const transportEv: string[] = [];
  let transport: StageStatus = "unknown";
  if (latest) {
    const rssi = statusFor(latest.rssi, FIELDS.rssi.thresholds);
    const snr = statusFor(latest.snr, FIELDS.snr.thresholds);
    transport = rssi === "critical" || snr === "critical" ? "warn" : "ok";
    transportEv.push(`Last packet: RSSI ${latest.rssi ?? "—"} dBm, SNR ${latest.snr ?? "—"} dB.`);
    if (health?.history.ok && backend !== "fail") {
      const expected = Math.floor(3600 / publishIntervalS);
      const pct = Math.round((Math.min(health.history.count, expected) / expected) * 100);
      transportEv.push(`${health.history.count} of ${expected} expected packets arrived in the last hour (${pct}%).`);
      if (pct < 80) transport = "warn";
    }
    if (backend === "fail") transport = transport === "ok" ? "unknown" : transport;
  }

  // Device
  const deviceEv: string[] = [];
  let device: StageStatus = "unknown";
  if (latest) {
    device = "ok";
    const suspect = (["tempC", "humPct", "presHpa", "co2"] as const).filter((k) => {
      const bit = FIELDS[k].flagBit;
      return bit !== undefined && (latest.flags & bit) !== 0;
    });
    if (suspect.length) {
      device = "warn";
      deviceEv.push(`Node flagged suspect: ${suspect.map((k) => FIELDS[k].label).join(", ")}.`);
    } else {
      deviceEv.push("No sensor channel is flagged suspect in the last reading.");
    }
    if (backend === "fail" && device === "ok") device = "unknown";
  }

  return [
    stage("device", node, device, deviceEv),
    stage("transport", node, transport, transportEv),
    stage("backend", node, backend, backendEv),
    stage("storage", node, storage, storageEv),
    stage("client", node, client, clientEv),
  ];
}

/** Walks from the client back toward the device and names the single stage to investigate. */
export function localise(stages: readonly StageResult[]): PathVerdict {
  const by = (id: StageId) => stages.find((s) => s.id === id);
  if (by("client")?.status === "fail") return { stage: "client", text: "The failure is in the Client stage: the browser cannot reach this app's server routes." };
  if (by("storage")?.status === "fail") return { stage: "storage", text: "The Client works but the database cannot be read: the failure is in the Storage stage." };
  if (by("backend")?.status === "fail") {
    if (by("transport")?.status === "warn") return { stage: "transport", text: "No new data and the link was weak before it stopped: start with the Transport stage." };
    return {
      stage: null,
      text: "Storage works but no new data is arriving. The fault is upstream of Storage: run the independent checks for Device, Transport and Backend, in that order, until one fails.",
    };
  }
  const warn = stages.find((s) => s.status === "warn");
  if (warn) return { stage: warn.id, text: `Data flows end to end, but the ${warn.name} stage needs attention.` };
  if (stages.some((s) => s.status === "unknown")) return { stage: null, text: "Some stages could not be checked yet." };
  return { stage: null, text: "Every stage passes. Data flows from the node to this page." };
}
