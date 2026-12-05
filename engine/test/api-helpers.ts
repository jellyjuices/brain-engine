import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { addDays, today } from "../src/core/notes.ts";
import { createServer, type ServerOptions } from "../src/interface/server.ts";
import { makeBrain } from "./fixture.ts";

export const TOKEN = "owner-test-token";
process.env.BRAIN_TODAY = "2026-11-05";
export const now = today();

export function apiBrain(): string {
  const root = makeBrain();
  writeFileSync(join(root, "people/alex-sample.md"), "---\ntype: Person\ntitle: Alex Sample\ndescription: A sample person.\n---\n\n# To-dos\n\n# Notes\n");
  writeFileSync(join(root, "projects/garden-shed.md"), `---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\n# To-dos\n\n- [ ] Buy cedar boards · due ${now}\n- [ ] Pick a roof colour\n- [ ] Ask about the permit · waiting\n- [ ] Pour the base · due ${addDays(now, 3)}\n\n# Notes\n`);
  return root;
}

export interface Api {
  call: (method: string, path: string, body?: unknown, auth?: string | null) => Promise<{ status: number; data: any; headers: Headers }>;
  close: () => void;
  root: string;
  agentFile: string;
  base: string;
}

export async function startApi(opts: ServerOptions = {}, root = apiBrain()): Promise<Api> {
  const agentFile = join(mkdtempSync(join(tmpdir(), "brain-agent-")), "agent-token");
  const server = createServer(root, TOKEN, { agentTokenFile: agentFile, ...opts });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call: Api["call"] = async (method, path, body, auth = TOKEN) => {
    const res = await fetch(base + path, { method, headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, data: await res.json(), headers: res.headers };
  };
  return { call, close: () => server.close(), root, agentFile, base };
}

export async function withApi(fn: (api: Api) => Promise<void>, opts: ServerOptions = {}, root = apiBrain()): Promise<void> {
  const api = await startApi(opts, root);
  try {
    await fn(api);
  } finally {
    api.close();
  }
}

export async function apiFor(t: { after: (fn: () => void) => void }, root = apiBrain(), opts: ServerOptions = {}): Promise<Api> {
  const api = await startApi(opts, root);
  t.after(() => api.close());
  return api;
}
