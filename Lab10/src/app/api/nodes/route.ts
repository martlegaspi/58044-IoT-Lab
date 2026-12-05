import type { NextRequest } from "next/server";
import { nodeInfo } from "@/lib/server/env";
import { guard } from "@/lib/server/guard";
import { ok } from "@/lib/server/http";
import type { NodesResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const { env } = g;
  return ok<NodesResponse>({
    nodes: env.nodeIds.map(nodeInfo),
    settings: {
      publishIntervalS: env.publishIntervalS,
      staleAfterS: env.staleAfterS,
      demo: env.demo,
      authEnabled: env.authEnabled,
    },
    source: env.demo ? "demo" : "live",
    serverTime: Math.floor(Date.now() / 1000),
  });
}
