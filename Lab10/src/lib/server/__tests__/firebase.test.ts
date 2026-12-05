import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { fetchCurrent, fetchHistory } from "@/lib/server/firebase";
import type { ServerEnv } from "@/lib/server/env";
import { configProblems, getEnv } from "@/lib/server/env";

const env: ServerEnv = {
  dbUrl: "https://weather-test-default-rtdb.firebaseio.com",
  dbToken: "server-token",
  nodeIds: ["test_dador"],
  publishIntervalS: 60,
  staleAfterS: 180,
  demo: false,
  authEnabled: false,
  firebaseProjectId: null,
};

const fetchMock = vi.fn<typeof fetch>();

function respondWith(value: unknown): void {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(value), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function requestedUrl(): URL {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) throw new Error("Expected a Firebase request.");
  return new URL(String(call[0]));
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Firebase push-keyed readings", () => {
  it("uses live readings when demo mode is disabled", () => {
    vi.stubEnv("DEMO", "false");
    vi.stubEnv("FIREBASE_DB_URL", env.dbUrl!);
    vi.stubEnv("NODE_IDS", "test_dador");
    expect(getEnv()).toMatchObject({ demo: false, nodeIds: ["test_dador"] });
  });

  it("rejects the example token before requesting Firebase", () => {
    expect(configProblems({ ...env, dbToken: "replace-me" }).join(" ")).toContain("still replace-me");
  });

  it("explains why an Arduino API key cannot be used as a database token", () => {
    const problems = configProblems({ ...env, dbToken: "AIza-example-api-key" });
    expect(problems.join(" ")).toContain("An API key cannot authorize database reads");
    expect(problems.join(" ")).not.toContain("AIza-example-api-key");
    expect(configProblems(env)).toEqual([]);
    expect(configProblems({ ...env, demo: true, dbToken: "AIza-example-api-key" })).toEqual([]);
  });

  it("fetches the latest record ordered by ts", async () => {
    respondWith({
      "-P80t1C5Md0agy805RKP": { ts: 1796401802, tempC: 31.1, co2: 803, pm25: 77 },
    });

    const result = await fetchCurrent(env, "test_dador");
    const url = requestedUrl();

    expect(result.value).toMatchObject({ ts: 1796401802, tempC: 31.1, co2: 803, pm25: 77 });
    expect(url.pathname).toBe("/devices/test_dador.json");
    expect(url.searchParams.get("orderBy")).toBe('"ts"');
    expect(url.searchParams.get("limitToLast")).toBe("1");
    expect(url.searchParams.get("auth")).toBe("server-token");
  });

  it("queries a timestamp range and sorts push-keyed records by ts", async () => {
    respondWith({
      "-P-later": { ts: 1700000060, tempC: 22 },
      "-P-earlier": { ts: 1700000000, tempC: 21 },
    });

    const result = await fetchHistory(env, "test_dador", 1700000000, 1700000060);
    const url = requestedUrl();

    expect(result.value.map((record) => record.ts)).toEqual([1700000000, 1700000060]);
    expect(url.pathname).toBe("/devices/test_dador.json");
    expect(url.searchParams.get("orderBy")).toBe('"ts"');
    expect(url.searchParams.get("startAt")).toBe("1700000000");
    expect(url.searchParams.get("endAt")).toBe("1700000060");
  });
});
