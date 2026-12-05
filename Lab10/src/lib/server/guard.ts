import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import type { ApiErrorBody } from "@/lib/types";
import { authProblem } from "@/lib/server/auth";
import { configProblems, getEnv, type ServerEnv } from "@/lib/server/env";
import { fail } from "@/lib/server/http";

/** Shared preamble for every route: config check, then auth. */
export async function guard(req: NextRequest): Promise<{ env: ServerEnv } | { response: NextResponse<ApiErrorBody> }> {
  const env = getEnv();
  const problems = configProblems(env);
  if (problems.length > 0) {
    return { response: fail(500, "The server is not configured yet.", problems.join(" ")) };
  }
  const authError = await authProblem(req, env);
  if (authError) return { response: fail(401, authError, "Sign in with your class account.") };
  return { env };
}

/** Validates ?node= against NODE_IDS so no other database path can be requested. */
export function nodeParam(env: ServerEnv, value: string | null): string | null {
  return value !== null && env.nodeIds.includes(value) ? value : null;
}

/**
 * Demo only: parses the client's "Simulate node offline" state, "node:since,node:since".
 * Ignored entirely in live mode.
 */
export function offlineMap(env: ServerEnv, value: string | null): Map<string, number> {
  const map = new Map<string, number>();
  if (!env.demo || !value) return map;
  for (const part of value.split(",")) {
    const [node, since] = part.split(":");
    const n = Number(since);
    if (node && env.nodeIds.includes(node) && Number.isInteger(n)) map.set(node, n);
  }
  return map;
}
