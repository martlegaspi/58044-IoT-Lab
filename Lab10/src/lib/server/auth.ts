import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import type { ServerEnv } from "@/lib/server/env";

const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

/**
 * When AUTH_ENABLED is true, every /api route requires a valid Firebase ID token
 * (Authorization: Bearer …). Verification uses Google's public keys, so no
 * service-account secret is needed. Returns an error message or null.
 */
export async function authProblem(req: NextRequest, env: ServerEnv): Promise<string | null> {
  if (!env.authEnabled) return null;
  if (!env.firebaseProjectId) return "Sign-in is enabled but the Firebase project id is not configured.";
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return "Please sign in.";
  try {
    await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${env.firebaseProjectId}`,
      audience: env.firebaseProjectId,
    });
    return null;
  } catch {
    return "Your session has expired. Please sign in again.";
  }
}
