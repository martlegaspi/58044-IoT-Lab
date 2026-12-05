import "server-only";
import { parseHistory } from "@/lib/record";
import type { TelemetryRecord } from "@/lib/types";
import type { ServerEnv } from "@/lib/server/env";
import { UpstreamError } from "@/lib/server/http";

const TIMEOUT_MS = 8000;

export interface Timed<T> {
  value: T;
  ms: number;
  status: number;
}

function explain(status: number): UpstreamError {
  if (status === 401 || status === 403) {
    return new UpstreamError(
      "Firebase refused the request (permission denied).",
      status,
      "Check FIREBASE_DB_TOKEN and that your rules allow that token to read /devices.",
    );
  }
  if (status === 404) {
    return new UpstreamError("Firebase database not found.", status, "Check FIREBASE_DB_URL against the URL in the Firebase console.");
  }
  if (status === 400) {
    return new UpstreamError(
      "Firebase rejected the query.",
      status,
      'Check that every reading has a numeric "ts" field and that /devices/$node rules index "ts" with .indexOn.',
    );
  }
  return new UpstreamError(`Firebase answered with HTTP ${status}.`, status, "Try again in a minute; check status.firebase.google.com if it persists.");
}

/**
 * GET {BASE}/{path}.json?{query}&auth={TOKEN}. The token is appended here, on the
 * server, and never leaves it. Query values are JSON-encoded as Firebase expects.
 */
async function get(env: ServerEnv, path: string, query: Record<string, string>): Promise<Timed<unknown>> {
  if (!env.dbUrl || !env.dbToken) {
    throw new UpstreamError("The database is not configured.", 0, "Set FIREBASE_DB_URL and FIREBASE_DB_TOKEN, or set DEMO=true.");
  }
  const params = Object.entries(query).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  params.push(`auth=${encodeURIComponent(env.dbToken)}`);
  const url = `${env.dbUrl}/${path}.json?${params.join("&")}`;
  const started = performance.now();
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    throw new UpstreamError(
      timedOut ? `Firebase did not answer within ${TIMEOUT_MS / 1000} s.` : "Could not reach Firebase.",
      0,
      "Check FIREBASE_DB_URL and the server's internet access.",
    );
  }
  const ms = Math.round(performance.now() - started);
  if (!res.ok) throw explain(res.status);
  return { value: (await res.json()) as unknown, ms, status: res.status };
}

/** Reads the newest push-keyed record under {BASE}/devices/{NODE}. */
export async function fetchCurrent(env: ServerEnv, node: string): Promise<Timed<TelemetryRecord | null>> {
  const r = await get(
    env,
    `devices/${encodeURIComponent(node)}`,
    { orderBy: '"ts"', limitToLast: "1" },
  );
  return { ...r, value: parseHistory(r.value).at(-1) ?? null };
}

/**
 * Bounded range query over push-keyed readings ordered by their numeric ts field.
 */
export async function fetchHistory(
  env: ServerEnv,
  node: string,
  from: number,
  to: number | null,
): Promise<Timed<TelemetryRecord[]>> {
  const query: Record<string, string> = { orderBy: '"ts"', startAt: String(from) };
  if (to !== null) query.endAt = String(to);
  const r = await get(env, `devices/${encodeURIComponent(node)}`, query);
  return { ...r, value: parseHistory(r.value) };
}
