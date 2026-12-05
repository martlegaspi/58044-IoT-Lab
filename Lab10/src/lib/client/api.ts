import type { ApiErrorBody } from "@/lib/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly hint: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type TokenGetter = () => Promise<string | null>;

function isErrorBody(v: unknown): v is ApiErrorBody {
  return typeof v === "object" && v !== null && "error" in v && "hint" in v;
}

async function request(path: string, params: Record<string, string | number | undefined>, getToken: TokenGetter, signal?: AbortSignal): Promise<Response> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`${path}${qs.size ? `?${qs}` : ""}`, {
      cache: "no-store",
      signal,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("Can't reach the dashboard server.", "Check your internet connection, then retry.", 0);
  }
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    if (isErrorBody(body)) throw new ApiError(body.error, body.hint, res.status);
    throw new ApiError(`The server answered with HTTP ${res.status}.`, "Retry in a moment.", res.status);
  }
  return res;
}

/** GET a JSON route handler, adding the Firebase ID token when sign-in is on. */
export async function apiGet<T>(path: string, params: Record<string, string | number | undefined>, getToken: TokenGetter, signal?: AbortSignal): Promise<T> {
  const res = await request(path, params, getToken, signal);
  return (await res.json()) as T;
}

/** GET a file (CSV) and hand it to the browser as a download. */
export async function apiDownload(path: string, params: Record<string, string | number | undefined>, getToken: TokenGetter, fallbackName: string): Promise<void> {
  const res = await request(path, params, getToken);
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? fallbackName;
  downloadBlob(await res.blob(), name);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function errorText(err: unknown): { message: string; hint: string } {
  if (err instanceof ApiError) return { message: err.message, hint: err.hint };
  return { message: "Something went wrong.", hint: "Reload the page. If it keeps happening, check the server logs." };
}
