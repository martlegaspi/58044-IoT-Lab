import type { NextRequest } from "next/server";
import { demoCurrent, demoHistory } from "@/lib/server/demo";
import { fetchCurrent, fetchHistory } from "@/lib/server/firebase";
import { guard, nodeParam, offlineMap } from "@/lib/server/guard";
import { fail, ok, UpstreamError } from "@/lib/server/http";
import type { HealthResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const WINDOW_S = 3600;

function errorOf(err: unknown): { status: number; error: string } {
  if (err instanceof UpstreamError) return { status: err.status, error: `${err.message} ${err.hint}` };
  return { status: 0, error: "Unexpected server error." };
}

/** Independent server-side probes for the Path check page: reads current and the last hour of history separately. */
export async function GET(req: NextRequest) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const { env } = g;
  const node = nodeParam(env, req.nextUrl.searchParams.get("node"));
  if (!node) return fail(400, "Pick a node first.", `Use one of: ${env.nodeIds.join(", ")}.`);
  const now = Math.floor(Date.now() / 1000);

  let current: HealthResponse["current"];
  let history: HealthResponse["history"];

  if (env.demo) {
    const ctx = { node, index: env.nodeIds.indexOf(node), intervalS: env.publishIntervalS, now };
    const offline = offlineMap(env, req.nextUrl.searchParams.get("offline")).get(node) ?? null;
    const t0 = performance.now();
    const cur = demoCurrent(ctx, offline);
    current = { ok: true, status: 200, ms: Math.round(performance.now() - t0), ts: cur?.ts ?? null };
    const t1 = performance.now();
    const recs = demoHistory(ctx, now - WINDOW_S, now, offline);
    history = { ok: true, status: 200, ms: Math.round(performance.now() - t1), count: recs.length, latestTs: recs.at(-1)?.ts ?? null };
  } else {
    try {
      const r = await fetchCurrent(env, node);
      current = { ok: true, status: r.status, ms: r.ms, ts: r.value?.ts ?? null };
    } catch (err) {
      current = { ok: false, ms: 0, ts: null, ...errorOf(err) };
    }
    try {
      const r = await fetchHistory(env, node, now - WINDOW_S, null);
      history = { ok: true, status: r.status, ms: r.ms, count: r.value.length, latestTs: r.value.at(-1)?.ts ?? null };
    } catch (err) {
      history = { ok: false, ms: 0, count: 0, latestTs: null, ...errorOf(err) };
    }
  }

  return ok<HealthResponse>({
    node,
    source: env.demo ? "demo" : "live",
    serverTime: now,
    current,
    history,
  });
}
