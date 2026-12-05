import "server-only";
import { DEFAULT_PUBLISH_INTERVAL_S, DEFAULT_STALE_AFTER_S, NODES } from "@/config";
import type { NodeInfo } from "@/lib/types";

export interface ServerEnv {
  dbUrl: string | null;
  dbToken: string | null;
  nodeIds: string[];
  publishIntervalS: number;
  staleAfterS: number;
  demo: boolean;
  authEnabled: boolean;
  firebaseProjectId: string | null;
}

function positiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

function flag(raw: string | undefined): boolean | null {
  if (raw === undefined || raw.trim() === "") return null;
  return raw.trim().toLowerCase() === "true";
}

export function getEnv(): ServerEnv {
  const dbUrl = process.env.FIREBASE_DB_URL?.trim().replace(/\/+$/, "") || null;
  // DEMO unset → demo only when no database is configured.
  const demo = flag(process.env.DEMO) ?? dbUrl === null;
  const ids = (process.env.NODE_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z0-9_-]{1,64}$/.test(s));
  return {
    dbUrl,
    dbToken: process.env.FIREBASE_DB_TOKEN?.trim() || null,
    nodeIds: ids.length > 0 ? [...new Set(ids)] : demo ? NODES.map((n) => n.id) : [],
    publishIntervalS: positiveInt(process.env.PUBLISH_INTERVAL_S, DEFAULT_PUBLISH_INTERVAL_S),
    staleAfterS: positiveInt(process.env.STALE_AFTER_S, DEFAULT_STALE_AFTER_S),
    demo,
    authEnabled: flag(process.env.AUTH_ENABLED) ?? false,
    firebaseProjectId:
      process.env.FIREBASE_PROJECT_ID?.trim() || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || null,
  };
}

/** Plain-language list of what is missing for live mode. */
export function configProblems(env: ServerEnv): string[] {
  const problems: string[] = [];
  if (env.nodeIds.length === 0) problems.push("NODE_IDS is empty. List your node ids, comma-separated.");
  if (env.demo) return problems;
  if (!env.dbUrl) problems.push("FIREBASE_DB_URL is not set.");
  // http:// is accepted only for a local Firebase emulator.
  else if (!/^https:\/\//.test(env.dbUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(env.dbUrl)) {
    problems.push("FIREBASE_DB_URL must start with https://.");
  }
  if (!env.dbToken) problems.push("FIREBASE_DB_TOKEN is not set.");
  else if (env.dbToken === "replace-me") {
    problems.push("FIREBASE_DB_TOKEN is still replace-me. Set a valid database credential in .env.local to read the Arduino data.");
  }
  else if (env.dbToken.startsWith("AIza")) {
    problems.push(
      "FIREBASE_DB_TOKEN contains a Firebase API key (DB_API_KEY in Arduino). " +
      "An API key cannot authorize database reads. Set FIREBASE_DB_TOKEN in .env.local " +
      "to a Realtime Database secret or a valid Firebase Auth ID token with read access to /devices, then restart the server.",
    );
  }
  if (env.authEnabled && !env.firebaseProjectId) {
    problems.push("AUTH_ENABLED is true but NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set.");
  }
  return problems;
}

export function nodeInfo(id: string): NodeInfo {
  return NODES.find((n) => n.id === id) ?? { id, name: id, group: "Unassigned", location: "Location not set" };
}
