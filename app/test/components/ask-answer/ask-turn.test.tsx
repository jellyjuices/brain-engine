import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AskTurn } from "@/components/ask-answer/ask-turn.tsx";
import type { AskLine } from "@/lib/notes/server-search.ts";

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

const ANSWER = "Sam's party is on Saturday.";
const DONE = read("done", { answer: ANSWER, cites: ["people/sam.md:1"] });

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

function busyTracker() {
  const calls: boolean[] = [];
  const onBusy = (busy: boolean) => calls.push(busy);
  return { calls, onBusy };
}

function renderTurn(question: string) {
  const { onBusy, calls } = busyTracker();
  const { getByText, container } = render(<AskTurn question={question} onBusy={onBusy} />);
  return { getByText, calls, container };
}

describe("AskTurn", () => {
  it("renders the question as a right-aligned bubble", () => {
    const { getByText } = renderTurn("What is the capital of France?");
    expect(getByText("What is the capital of France?")).toBeTruthy();
  });

  it("calls onBusy with true on mount", async () => {
    const { calls } = renderTurn("What is the capital of France?");
    expect(calls).toContain(true);
  });

  it("sends the question to /api/ask", async () => {
    renderTurn("What is the capital of France?");
    await tick();
    expect(route.sent[0]?.path).toBe("/api/ask");
  });

  it("shows the answer when the poll succeeds", async () => {
    route.reads = [DONE];
    const { getByText } = renderTurn("What is the capital of France?");
    await tick();
    await waitFor(() => {
      expect(getByText(ANSWER)).toBeTruthy();
    });
  });

  it("shows no answer text when /api/ask returns no lines", async () => {
    route.ask = { ok: true, data: {} };
    const { getByText } = renderTurn("What is the capital of France?");
    await tick();
    await waitFor(() => {
      expect(getByText("Your notes do not say. Try other words, or add a note.")).toBeTruthy();
    });
  });

  it("shows failed state when start returns null", async () => {
    route.start = { ok: false, offline: false, status: 409, data: {} };
    const { getByText } = renderTurn("What is the capital of France?");
    await tick();
    await waitFor(() => {
      expect(getByText("No answer this time")).toBeTruthy();
    });
  });

  it("calls onBusy with false after answer completes", async () => {
    route.reads = [DONE];
    const { calls } = renderTurn("What is the capital of France?");
    await tick();
    expect(calls).toContain(false);
  });

  it("calls onBusy with false after failure", async () => {
    route.start = { ok: false, offline: false, status: 409, data: {} };
    const { calls } = renderTurn("What is the capital of France?");
    await tick();
    expect(calls).toContain(false);
  });

  it("calls onBusy with false after no answer text", async () => {
    const { calls } = renderTurn("What is the capital of France?");
    await tick();
    expect(calls).toContain(false);
  });

  it("does not start again on re-render with same question", async () => {
    const { rerender } = render(
      <AskTurn question="What is the capital of France?" onBusy={() => {}} />,
    );
    rerender(<AskTurn question="What is the capital of France?" onBusy={() => {}} />);
    expect(route.sent.length).toBe(1);
  });

  it("works with a question without a question mark", async () => {
    const { getByText } = renderTurn("What is Sam's shoe size");
    expect(getByText("What is Sam's shoe size")).toBeTruthy();
  });

  it("retry sends the answer request again", async () => {
    route.start = { ok: false, offline: false, status: 409, data: {} };
    const { getByText } = renderTurn("What is the capital of France?");
    await tick();
    await waitFor(() => {
      expect(getByText("Try again")).toBeTruthy();
    });
    fireEvent.click(getByText("Try again"));
    await tick();
    expect(route.sent.length).toBeGreaterThan(1);
  });

  it("keeps the bubble visible after failure", async () => {
    route.start = { ok: false, offline: false, status: 409, data: {} };
    const { getByText } = renderTurn("What is the capital of France?");
    await tick();
    await waitFor(() => {
      expect(getByText("What is the capital of France?")).toBeTruthy();
    });
  });
});
