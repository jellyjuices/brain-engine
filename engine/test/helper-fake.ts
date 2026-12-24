import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { writeFileSync } from "node:fs";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { TEST_CONFIG } from "./fixture.ts";

export const MODEL = "sample-model:7b";

export interface Seen {
  path: string;
  body: Record<string, any>;
  auth?: string;
}

export interface FakeHelper {
  url: string;
  seen: Seen[];
  replies: unknown[];
  held: Promise<void>;
  close: () => void;
}

const reply = (content: string, finish = "stop") => ({ choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: finish }] });
export const good = (value: unknown) => reply(JSON.stringify(value));
export const REDIRECT = Symbol("redirect");
export const HOLD = Symbol("hold");
export const BAD_REQUEST = Symbol("bad-request");
export const notReady = (status: number) => ({ notReady: status });
export const refused = (status: number, error: unknown) => ({ refused: { status, body: { error } } });
export const cut =(content: string) => reply(content, "length");
export const fencedReply = (value: unknown) => reply("```json\n" + JSON.stringify(value) + "\n```");

function errorJson(res: ServerResponse, status: number, message: string): void {
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify({ error: { message } }));
}

function answer(res: ServerResponse, body: unknown): void {
  const status = (body as { notReady?: number } | undefined)?.notReady;
  if (body === BAD_REQUEST) return errorJson(res, 400, "response_format is not supported");
  if (status) return errorJson(res, status, "The model is not loaded.");
  const no = (body as { refused?: { status: number; body: unknown } } | undefined)?.refused;
  if (no) return void res.writeHead(no.status, { "Content-Type": "application/json" }).end(JSON.stringify(no.body));
  if (body === REDIRECT) return void res.writeHead(307, { Location: "http://192.0.2.10/v1/chat/completions" }).end();
  res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

async function record(req: IncomingMessage, seen: Seen[]): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const auth = req.headers.authorization;
  seen.push({ path: req.url ?? "", body: JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"), ...(auth ? { auth } : {}) });
}

export async function fakeHelper(): Promise<FakeHelper> {
  const seen: Seen[] = [];
  const replies: unknown[] = [];
  let heard = () => {};
  const held = new Promise<void>((done) => (heard = done));
  const server: Server = createServer(async (req, res) => {
    await record(req, seen);
    const body = req.url === "/v1/chat/completions" ? replies.shift() : { done: true };
    if (body === HOLD) return heard();
    answer(res, body);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { url, seen, replies, held, close: () => (server.closeAllConnections(), server.close()) };
}

export function setHelperLines(lines: Record<string, string>): void {
  writeFileSync(join(TEST_CONFIG, "env"), Object.entries(lines).map(([k, v]) => `${k}=${v}\n`).join(""));
}

export const helperOn = (url: string) => setHelperLines({ BRAIN_HELPER_URL: url, BRAIN_HELPER_MODEL: MODEL });
export const helperOff = () => setHelperLines({});
