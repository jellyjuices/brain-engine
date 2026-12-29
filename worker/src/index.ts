import { brainLocked, hasValidSession, requireRelayToken, type Env } from "./auth.ts";
import { json, jsonError, withHeaders } from "./headers.ts";
import { calendarFeed } from "./calendar.ts";
import {
  approveClaim,
  claimStatus,
  listClaims,
  refuseClaim,
  requireTrustedDevice,
} from "./claims.ts";
import {
  findDevice,
  missingDatabase,
  notPaired,
  pairingRequired,
  withRenewedKey,
} from "./devices.ts";
import { deleteDevice, listDevices, mintCode, pair } from "./pair.ts";
import { proxyToMac } from "./proxy.ts";
import { ack, addToInbox, pending } from "./relay.ts";
import { renameDevice } from "./rename.ts";
import { isCrossOrigin } from "./same-origin.ts";
import { lock, unlock, unlockStatus } from "./unlock.ts";

function methodNotAllowed() {
  return jsonError("Method not allowed", 405);
}

type Handler = (request: Request, env: Env) => Response | Promise<Response>;
type Methods = Record<string, Handler>;

const RELAY: Record<string, Methods> = {
  "/relay/pending": { GET: (_request, env) => pending(env) },
  "/relay/ack": { POST: (request, env) => ack(env, request) },
  "/relay/devices": { GET: (request, env) => listDevices(env, request) },
};

const RELAY_DEVICE_PREFIX = "/relay/devices/";

function relayDevice(id: string): Methods {
  return {
    PATCH: (request, env) => renameDevice(env, request, id, true),
    DELETE: (request, env) => deleteDevice(env, request, id),
  };
}

const OPEN_API: Record<string, Methods> = {
  "/api/unlock": {
    POST: (request, env) => unlock(env, request),
    GET: (request, env) => unlockStatus(env, request),
  },
};

const MAC_ONLY = "/api/agent-token";

const LOCKED_API: Record<string, Methods> = {
  "/api/lock": { POST: () => lock() },
  "/api/inbox": { POST: (request, env) => addToInbox(env, request) },
  "/api/devices": { GET: (request, env) => listDevices(env, request) },
};

const DEVICE_PREFIX = "/api/devices/";

function deviceIdIn(pathname: string, prefix = DEVICE_PREFIX): string {
  const id = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : "";
  return id.includes("/") ? "" : id;
}

const CLAIMS = "/api/pair/claims";
const RELAY_CLAIMS = "/relay/claims";

function claimMethods(pathname: string, list: string): Methods | undefined {
  if (pathname === list) return { GET: (_request, env) => listClaims(env) };
  const id = deviceIdIn(pathname, `${list}/`);
  return id
    ? {
        POST: (_request, env) => approveClaim(env, id),
        DELETE: (_request, env) => refuseClaim(env, id),
      }
    : undefined;
}

async function trustedClaims(methods: Methods, request: Request, env: Env): Promise<Response> {
  const denied = missingDatabase(env) ?? (await requireTrustedDevice(env, request));
  return denied ?? byMethod(methods, request, env);
}

function byMethod(methods: Methods, request: Request, env: Env): Response | Promise<Response> {
  const handler = Object.hasOwn(methods, request.method) ? methods[request.method] : undefined;
  return handler ? handler(request, env) : methodNotAllowed();
}

async function relay(request: Request, env: Env, pathname: string): Promise<Response> {
  const denied = await requireRelayToken(env, request);
  if (denied) return denied;
  const deviceId = deviceIdIn(pathname, RELAY_DEVICE_PREFIX);
  const methods = deviceId
    ? relayDevice(deviceId)
    : (claimMethods(pathname, RELAY_CLAIMS) ?? RELAY[pathname]);
  return methods ? byMethod(methods, request, env) : jsonError("Not found", 404);
}

const PAIR_API: Record<string, Methods> = {
  "/api/pair": { POST: (request, env) => pair(env, request) },
  "/api/pair/code": { POST: (request, env) => mintCode(env, request) },
  "/api/pair/claim": { GET: (request, env) => claimStatus(env, request) },
};

async function pairedApi(request: Request, env: Env, pathname: string): Promise<Response> {
  const open = OPEN_API[pathname];
  if (open) return byMethod(open, request, env);
  const deviceId = deviceIdIn(pathname);
  if (deviceId && request.method === "PATCH") return renameDevice(env, request, deviceId);
  if (!(await hasValidSession(env, request))) return brainLocked();
  const locked = LOCKED_API[pathname];
  if (locked) return byMethod(locked, request, env);
  if (deviceId)
    return request.method === "DELETE"
      ? deleteDevice(env, request, decodeURIComponent(deviceId))
      : methodNotAllowed();
  return proxyToMac(request, env);
}

async function api(request: Request, env: Env, pathname: string): Promise<Response> {
  if (pathname === "/api/health") return json({ ok: true });
  if (pathname.toLowerCase().startsWith(MAC_ONLY))
    return jsonError("Do this on your home server", 403);
  const open = PAIR_API[pathname];
  if (open) return byMethod(open, request, env);
  const claims = claimMethods(pathname, CLAIMS);
  if (claims) return trustedClaims(claims, request, env);
  if (!pairingRequired(env, request)) return pairedApi(request, env, pathname);
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const device = await findDevice(env, request);
  if (!device) return notPaired();
  return withRenewedKey(await pairedApi(request, env, pathname), device);
}

async function route(request: Request, env: Env): Promise<Response> {
  if (isCrossOrigin(request)) return jsonError("That origin may not change this brain", 403);
  const { pathname } = new URL(request.url);
  if (pathname.startsWith("/relay/")) return relay(request, env, pathname);
  if (pathname.startsWith("/cal/")) return calendarFeed(request, env);
  return pathname.startsWith("/api/") ? api(request, env, pathname) : jsonError("Not found", 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const response = await route(request, env);
    return withHeaders(response, new URL(request.url).pathname);
  },
};
