import "server-only";
import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/lib/types";

const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(body: T): NextResponse<T> {
  return NextResponse.json(body, { headers: NO_STORE });
}

export function fail(status: number, error: string, hint: string): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error, hint }, { status, headers: NO_STORE });
}

/** Error raised when Firebase answers badly; carries a plain-language fix. */
export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly hint: string,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

export function failFrom(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof UpstreamError) return fail(502, err.message, err.hint);
  console.error(err);
  return fail(500, "The server hit an unexpected error.", "Check the server logs (Vercel → Deployments → Functions).");
}

export function intParam(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}
