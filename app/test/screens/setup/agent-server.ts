import { vi } from "vitest";
import type { AgentRead, FoundModel } from "@/lib/sync/agent-api.ts";
import { reply } from "../../shell/shell-setup.tsx";

export const LARGE: FoundModel = {
  name: "qwen3.6:35b-mlx",
  from: "Ollama",
  url: "http://127.0.0.1:11434",
};
export const SMALL: FoundModel = {
  name: "gemma-4-12b",
  from: "LM Studio",
  url: "http://127.0.0.1:1234",
};

const NO_AGENT: AgentRead = {
  kind: "none",
  name: null,
  has_token: false,
  last_call: null,
};

const CLAUDE_FILE = { name: "brain.mcpb", type: "application/zip", file: btoa("PK file") };

const APP_NAMES: Record<string, string> = { claude: "Claude", other: "Your AI app" };

export function fakeAgentServer(first: Partial<AgentRead> = {}, found: FoundModel[] = []) {
  const server = {
    agent: { ...NO_AGENT, ...first } as AgentRead,
    models: found,
    refusal: undefined as { status: number; body: object } | undefined,
    away: false,
    ai: true,
    tokens: 0,
    links: [] as unknown[],
  };

  function link(body: { kind: string; model?: string }) {
    server.links.push(body);
    if (server.refusal) return reply(server.refusal.status, server.refusal.body);
    const linked = { kind: body.kind, name: body.model ?? APP_NAMES[body.kind] };
    server.agent = { ...server.agent, ...linked } as AgentRead;
    return reply(200, linked);
  }

  function makeToken() {
    server.tokens += 1;
    server.agent = { ...server.agent, has_token: true };
    return reply(200, { token: `sample-token-${server.tokens}` });
  }

  const routes: Record<string, (init?: RequestInit) => Response> = {
    "GET /api/agent": () => reply(200, server.agent),
    "GET /api/privacy": () => reply(200, { ai: server.ai, words: [] }),
    "GET /api/models": () => reply(200, { models: server.models }),
    "PUT /api/agent": (init) => link(JSON.parse(String(init?.body))),
    "POST /api/agent-token": makeToken,
    "GET /api/agent/claude-file": () => reply(200, CLAUDE_FILE),
  };

  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (server.away) throw new TypeError("offline");
    const route = routes[`${init?.method ?? "GET"} ${path}`];
    return route ? route(init) : reply(404);
  });

  return server;
}
