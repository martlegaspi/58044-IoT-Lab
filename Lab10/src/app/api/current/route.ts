import type { NextRequest } from "next/server";
import { demoCurrent } from "@/lib/server/demo";
import { fetchCurrent } from "@/lib/server/firebase";
import { guard, nodeParam, offlineMap } from "@/lib/server/guard";
import { fail, failFrom, ok } from "@/lib/server/http";
import type { CurrentResponse, TelemetryRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/current            → latest reading of every node
 *  GET /api/current?node=ID    → latest reading of one node */
export async function GET(req: NextRequest) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const { env } = g;
  const params = req.nextUrl.searchParams;
  const requested = params.get("node");
  const node = nodeParam(env, requested);
  if (requested !== null && node === null) {
    return fail(404, `Unknown node "${requested}".`, `Use one of: ${env.nodeIds.join(", ")}.`);
  }
  const nodes = node ? [node] : env.nodeIds;
  const now = Math.floor(Date.now() / 1000);

  try {
    const readings: Record<string, TelemetryRecord | null> = {};
    if (env.demo) {
      const offline = offlineMap(env, params.get("offline"));
      for (const id of nodes) {
        readings[id] = demoCurrent(
          { node: id, index: env.nodeIds.indexOf(id), intervalS: env.publishIntervalS, now },
          offline.get(id) ?? null,
        );
      }
    } else {
      const results = await Promise.all(nodes.map((id) => fetchCurrent(env, id)));
      nodes.forEach((id, i) => {
        readings[id] = results[i]?.value ?? null;
      });
    }
    return ok<CurrentResponse>({ readings, source: env.demo ? "demo" : "live", serverTime: now });
  } catch (err) {
    return failFrom(err);
  }
}
