import { createServer as httpServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { health } from "./server-reads.ts";
import { readBody } from "./server-context.ts";
import { send } from "./server-send.ts";
import { DEFAULT_PORT, HttpError, isLocalApp, loadToken, serveApp, tokenPath } from "./server-auth.ts";
import { AGENT_RATE, agentTokenPath, callerOf, RateLimit } from "./server-agent.ts";
import { snapshot, withCheck, withUndoId } from "./server-check.ts";
import { launchdRunsServer } from "../core/job-control.ts";
import { logMark } from "../core/log.ts";
import { AI_OFF, aiOn } from "../core/privacy.ts";
import type { Caller } from "./api-types.ts";
import { matchRoute, type Route } from "./routes/table.ts";
import { asCaller } from "./as-caller.ts";
import { handleMcp, isMcp } from "./mcp/http.ts";
import { startJobs } from "../helper/worker.ts";
import { SIGN_IN_BACK, signInBack } from "./routes/plugin-sign-in.ts";

export interface ServerOptions {
  agentTokenFile?: string;
  agentRate?: number;
  startsAgain?: () => boolean;
}

interface Serving {
  root: string;
  token: string;
  agentFile: string;
  limit: RateLimit;
}

const WRITES = new Set(["POST", "PUT", "DELETE"]);
const STOP_LIMIT_MS = 30_000;

function authorize(req: IncomingMessage, { token, agentFile, limit }: Serving) {
  const caller = callerOf(req, token, agentFile);
  if (!caller) throw new HttpError(401, "A token is needed.");
  const wait = caller === "agent" ? limit.take() : 0;
  if (wait) throw new HttpError(429, "Too many calls. Wait a little and try again.", { retry_after: wait });
  return caller;
}

const hasBody = (method: string) => method === "POST" || method === "PUT" || method === "DELETE";
const isAdd = (method: string, url: URL) => method === "POST" && url.pathname === "/api/add";

function requestUrl(req: IncomingMessage): URL {
  try {
    return new URL(req.url ?? "/", "http://localhost");
  } catch {
    throw new HttpError(400, "That address is not valid.");
  }
}

function refuseCaller(route: Route, caller: Caller, onHomeServer: boolean): void {
  if ((route.owner || route.mcp === false) && caller !== "owner") throw new HttpError(403, "Only the owner can do that.");
  if (route.local && !onHomeServer) throw new HttpError(403, "Do this on your home server");
}

async function handle(serving: Serving, url: URL, req: IncomingMessage, stopAfterAnswer?: () => void): Promise<unknown> {
  const { root, token, agentFile } = serving;
  if (!url.pathname.startsWith("/api/")) throw new HttpError(404, "Not found.");
  if (url.pathname === "/api/health") return health(root);
  const caller = authorize(req, serving);
  const method = req.method ?? "GET";
  if (caller === "agent" && !aiOn() && !isAdd(method, url)) throw new HttpError(403, AI_OFF);
  const { route, rest } = matchRoute(method, url.pathname);
  refuseCaller(route, caller, isLocalApp(req, token));
  if (route.raw) return route.handler({ root, url, body: {}, caller, agentFile, req }, rest);
  const body = hasBody(method) ? await readBody(req) : {};
  return asCaller(caller, root,() => withWriteCheck(root, method, () => route.handler({ root, url, body, caller, agentFile, stopAfterAnswer }, rest)));
}

async function withWriteCheck(root: string, method: string, run: () => unknown): Promise<unknown> {
  const before = WRITES.has(method) ? snapshot(root) : undefined;
  const mark = logMark(root);
  const result = await run();
  return before ? withUndoId(root, mark, withCheck(root, before, result)) : result;
}

function fail(res: ServerResponse, e: unknown): void {
  if (res.headersSent) return void res.destroy();
  if (e instanceof HttpError) return send(res, e.status, { error: e.message, ...e.extra }, e.status === 429 ? { "Retry-After": String(e.extra.retry_after) } : {});
  if (e instanceof URIError) return send(res, 400, { error: "That address is not valid." });
  console.error(e);
  send(res, 500, { error: "Something went wrong." });
}

function stopServer(server: Server): void {
  server.keepAliveTimeout = 1;
  server.close();
  setTimeout(() => server.closeAllConnections(), STOP_LIMIT_MS).unref();
}

export function createServer(root: string, token: string, opts: ServerOptions = {}): Server {
  const agentFile = opts.agentTokenFile ?? agentTokenPath();
  const limit = new RateLimit(opts.agentRate ?? AGENT_RATE);
  const startsAgain = opts.startsAgain ?? launchdRunsServer;
  async function respond(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = requestUrl(req);
    if (isMcp(req.url)) return handleMcp(req, res, { root, agentFile, limit });
    if (url.pathname === SIGN_IN_BACK) return signInBack(req, res);
    if (!(req.url ?? "/").startsWith("/api/")) return serveApp(req, res, token);
    const stopAfterAnswer = startsAgain() ? () => void res.once("close", () => stopServer(server)) : undefined;
    send(res, 200, await handle({ root, token, agentFile, limit }, url, req, stopAfterAnswer));
  }
  const server = httpServer((req, res) => void respond(req, res).catch((e: unknown) => fail(res, e)));
  return server;
}

const LOOPBACK = new Set(["127.0.0.1", "localhost", "::1"]);

export function checkHost(host: string): void {
  if (!LOOPBACK.has(host)) throw new Error(`brain serve only listens on the home server itself (127.0.0.1). It will not bind ${host}. Use the tunnel to reach it.`);
}

export function serve(root: string, opts: { host?: string; port?: number } = {}, say: (s: string) => void = console.log): Promise<number> {
  const host = opts.host ?? "127.0.0.1";
  const port = opts.port ?? DEFAULT_PORT;
  checkHost(host);
  const server = createServer(root, loadToken(tokenPath(), say));
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      say(`brain serve is listening on http://${host}:${port}`);
      startJobs(root);
    });
    server.once("close", () => resolve(0));
    for (const sig of ["SIGINT", "SIGTERM"] as const) process.once(sig, () => server.close());
  });
}
