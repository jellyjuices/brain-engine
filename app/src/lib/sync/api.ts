import { copy } from "@/content/index.ts";
export const LOCKED_EVENT = "brain:locked";
export const UNLINKED_EVENT = "brain:unlinked";
const UNLINKED_ERROR = "Pair this device first";

export type ApiResult<T = unknown> =
  | { ok: true; status: number; data: T }
  | { ok: false; offline: true }
  | {
      ok: false;
      offline: false;
      status: number;
      error: string;
      retryAfter?: number;
      data?: Record<string, unknown>;
    };

export interface ApiOptions {
  method?: string;
  body?: unknown;
  quiet401?: boolean;
  raw?: Blob;
}

function requestBody(opts: ApiOptions): { headers?: HeadersInit; body?: BodyInit } {
  if (opts.raw) return { headers: { "Content-Type": opts.raw.type }, body: opts.raw };
  if (opts.body === undefined) return {};
  return { headers: { "Content-Type": "application/json" }, body: JSON.stringify(opts.body) };
}

function tellRefused(error: unknown, quiet = false) {
  if (error === UNLINKED_ERROR) window.dispatchEvent(new Event(UNLINKED_EVENT));
  else if (!quiet) window.dispatchEvent(new Event(LOCKED_EVENT));
}

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<ApiResult<T>> {
  let res: Response;
  const sent = requestBody(opts);
  try {
    res = await fetch(path, {
      method: opts.method ?? (sent.body === undefined ? "GET" : "POST"),
      credentials: "same-origin",
      ...sent,
    });
  } catch {
    return { ok: false, offline: true };
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.status === 503 && data.offline === true) return { ok: false, offline: true };
  if (res.status === 401) tellRefused(data.error, opts.quiet401);
  if (res.ok) return { ok: true, status: res.status, data: data as T };

  const retry = Number(res.headers.get("Retry-After"));
  return {
    ok: false,
    offline: false,
    status: res.status,
    error: typeof data.error === "string" ? data.error : copy.sync.error,
    ...(retry > 0 && { retryAfter: retry }),
    data,
  };
}
