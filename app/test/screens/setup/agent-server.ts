import { vi } from "vitest";
import type { AgentRead, FoundModel } from "@/lib/sync/agent-api.ts";
import type { SetupChoice } from "@/lib/sync/setup-api.ts";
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
    setup: undefined as SetupChoice | undefined,
    answers: 0,
    inbox: 0,
    address: undefined as string | undefined,
  };

  function saveSetup(choice: SetupChoice) {
    server.setup = choice;
    return reply(200, choice);
  }

  function answerNotes() {
    const line = { id: "a1", date: "2026-11-05", text: "I sleep best with the window open." };
    const answers = Array.from({ length: server.answers }, () => ({ newest: line, older: [] }));
    return reply(200, {
      notes: [{ path: "me/health.md", title: "Health", answers }],
      inbox: server.inbox,
    });
  }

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
    "GET /api/setup": () => (server.setup ? reply(200, server.setup) : reply(404)),
    "PUT /api/setup": (init) => saveSetup(JSON.parse(String(init?.body))),
    "GET /api/intake/answers": answerNotes,
    "GET /api/online": () => reply(200, { step: "signIn", parts: [], address: server.address }),
    "GET /api/look": () => reply(200, { look: { brand: { name: "Ottilie" } } }),
    "GET /api/agent/claude-file": () => reply(200, CLAUDE_FILE),
  };

  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (server.away) throw new TypeError("offline");
    const route = routes[`${init?.method ?? "GET"} ${path}`];
    return route ? route(init) : reply(404);
  });

  return server;
}
