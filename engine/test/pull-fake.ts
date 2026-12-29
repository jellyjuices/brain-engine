import { createServer, type Server } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { configDir } from "../src/core/home.ts";
import type { Tokens } from "../src/plugins/oauth-token.ts";
import { readPluginSaved, writePluginSaved } from "../src/plugins/plugins.ts";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const FIGMA_TOKEN = "figd-secret-sample-token";

export interface McpSeen {
  method: string;
  auth: string;
  session?: string;
  params?: Record<string, any>;
}

export type McpMode = "json" | "stream" | "hold" | "refuse";

export interface FakeMcp {
  url: string;
  seen: McpSeen[];
  text: string;
  mode: McpMode;
  close: () => void;
}

function answer(id: number, method: string, text: string) {
  const result = method === "initialize" ? { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "fake", version: "1" } } : { content: [{ type: "text", text }] };
  return { jsonrpc: "2.0", id, result };
}

export async function fakeMcp(): Promise<FakeMcp> {
  const fake: FakeMcp = { url: "", seen: [], text: "", mode: "json", close: () => {} };
  const server: Server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    fake.seen.push({ method: body.method, auth: String(req.headers.authorization ?? ""), session: req.headers["mcp-session-id"] as string | undefined, params: body.params });
    if (body.id === undefined) return void res.writeHead(202).end();
    if (fake.mode === "hold" && body.method === "tools/call") return;
    if (fake.mode === "refuse") return void res.writeHead(401).end();
    const msg = JSON.stringify(answer(body.id, body.method, fake.text));
    if (fake.mode === "stream") return void res.writeHead(200, { "Content-Type": "text/event-stream", "Mcp-Session-Id": "s-1" }).end(`event: message\ndata: ${msg}\n\n`);
    res.writeHead(200, { "Content-Type": "application/json", "Mcp-Session-Id": "s-1" }).end(msg);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`;
  fake.close = () => (server.closeAllConnections(), server.close());
  return fake;
}

export function setOutside(lines: Record<string, string>): string {
  const file = join(mkdtempSync(join(tmpdir(), "brain-outside-")), "outside.env");
  writeFileSync(file, Object.entries(lines).map(([k, v]) => `${k}=${v}\n`).join(""));
  process.env.BRAIN_OUTSIDE_ENV = file;
  return file;
}

export function connectFigma(server: string, token = FIGMA_TOKEN, more: Partial<Tokens> = {}): void {
  setOutside({ FIGMA_MCP_URL: server });
  const signIn = join(configDir(), "plugin-figma-account");
  rmSync(signIn, { force: true });
  if (token) writeFileSync(signIn, JSON.stringify({ token_url: `${server}/token`, client_id: "brain-sample", resource: server, access_token: token, ...more }));
  writePluginSaved({ ...readPluginSaved(), figma: { on: true, setup: {} } });
}
