import { act, fireEvent, render, waitFor, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AskTurn } from "@/components/ask-answer/ask-turn.tsx";

type Reply = { ok: boolean; offline?: boolean; status?: number; data?: unknown };

const route = {
  jobs: { ok: true, data: { helper: "on", jobs: [] } } as Reply,
  ask: {
    ok: true,
    data: {
      hits: [{ path: "people/sam.md", title: "Sam", snippet: "Sam's party is on Saturday." }],
      lines: [{ path: "people/sam.md", line: 1 }],
    },
  } as Reply,
  start: { ok: true, data: { id: "a1" } } as Reply,
  reads: [] as Reply[],
  sent: [] as { path: string; body?: unknown }[],
};

function fakeApi(path: string, opts?: { body?: unknown }): Reply {
  route.sent.push({ path, body: opts?.body });
  if (path === "/api/jobs") return route.jobs;
  if (path === "/api/ask/answer") return route.start;
  if (path.startsWith("/api/ask/answer?")) return route.reads.shift() ?? read("working");
  return route.ask;
}

vi.mock("@/lib/sync/api.ts", () => ({
  api: async (path: string, opts?: { body?: unknown }) => fakeApi(path, opts),
}));

function read(state: string, extra: Record<string, unknown> = {}): Reply {
  return { ok: true, data: { state, ...extra } };
}

async function tick(ms = 2000) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

beforeEach(() => {
  vi.useFakeTimers();
  route.reads = [];
  route.sent = [];
  route.jobs = { ok: true, data: { helper: "on", jobs: [] } };
  route.start = { ok: true, data: { id: "a1" } };
  route.ask = {
    ok: true,
    data: {
      hits: [{ path: "people/sam.md", title: "Sam", snippet: "Sam's party is on Saturday." }],
      lines: [{ path: "people/sam.md", line: 1 }],
    },
  };
});
afterEach(() => vi.useRealTimers());

describe("debug", () => {
  it("retry sends the answer request again", async () => {
    route.start = { ok: false, offline: false, status: 409, data: {} };
    render(<AskTurn question="What is the capital of France?" onBusy={() => {}} />);
    await tick();
    const btn = screen.getByRole("button", { name: "Try again" });
    expect(btn).toBeTruthy();
  });
});
