import type { NextRequest } from "next/server";
import { FIELDS, GAP_FACTOR, MAX_RANGE_DAYS } from "@/config";
import { toCsv } from "@/lib/csv";
import { bucketFor } from "@/lib/range";
import { bucketize, insertGaps } from "@/lib/series";
import { demoHistory } from "@/lib/server/demo";
import { fetchHistory } from "@/lib/server/firebase";
import { guard, nodeParam, offlineMap } from "@/lib/server/guard";
import { fail, failFrom, intParam, ok } from "@/lib/server/http";
import { METRIC_KEYS, type HistoryResponse, type TelemetryRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/history?node=ID&from=UNIX&to=UNIX[&format=csv]
 * Always a bounded range query — the whole collection is never read.
 */
export async function GET(req: NextRequest) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const { env } = g;
  const params = req.nextUrl.searchParams;

  const node = nodeParam(env, params.get("node"));
  if (!node) return fail(400, "Pick a node first.", `Use one of: ${env.nodeIds.join(", ")}.`);

  const now = Math.floor(Date.now() / 1000);
  const from = intParam(params.get("from"));
  const to = Math.min(intParam(params.get("to")) ?? now, now);
  if (from === null) return fail(400, "The range has no start.", "Choose Daily, Weekly, Monthly or a custom range.");
  if (from >= to) return fail(400, "The range ends before it starts.", "Pick an end date after the start date.");
  if (to - from > MAX_RANGE_DAYS * 86_400) {
    return fail(400, `Ranges are limited to ${MAX_RANGE_DAYS} days.`, "Choose a shorter custom range.");
  }

  try {
    let records: TelemetryRecord[];
    let queryMs: number;
    if (env.demo) {
      const started = performance.now();
      const offline = offlineMap(env, params.get("offline")).get(node) ?? null;
      records = demoHistory({ node, index: env.nodeIds.indexOf(node), intervalS: env.publishIntervalS, now }, from, to, offline);
      queryMs = Math.round(performance.now() - started);
    } else {
      // Only bound the end when it is meaningfully in the past (custom ranges).
      const endBound = to < now - env.publishIntervalS ? to : null;
      const result = await fetchHistory(env, node, from, endBound);
      records = result.value.filter((r) => r.ts >= from && r.ts <= to);
      queryMs = result.ms;
    }

    if (params.get("format") === "csv") {
      const header = ["ts", "time_utc", ...METRIC_KEYS.map((k) => (FIELDS[k].unit ? `${k} (${FIELDS[k].unit})` : k)), "flags"];
      const rows = records.map((r) => [r.ts, new Date(r.ts * 1000).toISOString(), ...METRIC_KEYS.map((k) => r[k]), r.flags]);
      return new Response(toCsv([header, ...rows]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${node}_${from}_${to}${env.demo ? "_DEMO" : ""}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const bucketS = bucketFor(to - from);
    const points =
      bucketS === 0 ? insertGaps(records, env.publishIntervalS * GAP_FACTOR) : bucketize(records, from, to, bucketS);

    return ok<HistoryResponse>({
      node,
      from,
      to,
      bucketS,
      points,
      count: records.length,
      queryMs,
      source: env.demo ? "demo" : "live",
      serverTime: now,
    });
  } catch (err) {
    return failFrom(err);
  }
}
