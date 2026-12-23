import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FindAnswer } from "@/screens/find/find-answer.tsx";
import type { AskLine, RemoteSearch } from "@/lib/notes/server-search.ts";
import type { AnswerState } from "@/lib/sync/ask-api.ts";

type Reply = { ok: boolean; offline?: boolean; status?: number; data?: unknown };

const route = {
  jobs: { ok: true, data: { helper: "on", jobs: [] } } as Reply,
  ask: { ok: true, data: {} } as Reply,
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

const party: AskLine = {
  path: "people/sam-okafor.md",
  line: 12,
  date: "2026-11-28",
  text: "Sam's party is on Saturday December 12.",
  title: "Sam Okafor",
};
const ANSWER = "Sam's party is on Saturday December 12.";
const DONE = read("done", { answer: ANSWER, cites: ["people/sam-okafor.md:12"] });

function read(state: AnswerState["state"], extra: Partial<AnswerState> = {}): Reply {
  return { ok: true, data: { state, ...extra } };
}

const questionQ = "When is Sam's party?";
const otherQ = "Where is the garden shed?";

function makeRemote(q: string, lines?: AskLine[]): RemoteSearch {
  return { q, hits: [], lines };
}

beforeEach(() => {
  vi.useFakeTimers();
  route.reads = [];
  route.sent = [];
  route.jobs = { ok: true, data: { helper: "on", jobs: [] } };
  route.start = { ok: true, data: { id: "a1" } };
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

function answerCalls() {
  return route.sent.filter((call) => call.path === "/api/ask/answer");
}

async function tick(ms = 2000) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

const OFF = "The helper is off on your home server. Find shows what your notes say.";
const WORKING = "Finding the answer in your notes";

async function draw(q: string, remote: RemoteSearch | null) {
  const view = render(<FindAnswer q={q} remote={remote} />);
  await tick(0);
  return view;
}

describe("FindAnswer", () => {
  it("shows nothing while helper state is loading", () => {
    render(<FindAnswer q={questionQ} remote={null} />);
    expect(screen.queryByText(WORKING)).not.toBeInTheDocument();
    expect(screen.queryByText(OFF)).not.toBeInTheDocument();
  });

  it("shows the off sentence when helper is off", async () => {
    route.jobs = { ok: true, data: { helper: "off", jobs: [] } };
    await draw(questionQ, makeRemote(questionQ, [party]));
    expect(screen.getByText(OFF)).toBeInTheDocument();
    expect(answerCalls()).toHaveLength(0);
  });

  it("shows the off sentence when helper is not answering", async () => {
    route.jobs = { ok: true, data: { helper: "not answering", jobs: [] } };
    await draw(questionQ, makeRemote(questionQ, [party]));
    expect(screen.getByText(OFF)).toBeInTheDocument();
    expect(answerCalls()).toHaveLength(0);
  });

  it("shows working while remote is null", async () => {
    await draw(questionQ, null);
    expect(screen.getByText(WORKING)).toBeInTheDocument();
    expect(answerCalls()).toHaveLength(0);
  });

  it("sends the answer request when remote has lines", async () => {
    await draw(questionQ, makeRemote(questionQ, [party]));
    expect(screen.getByText(WORKING)).toBeInTheDocument();
    expect(answerCalls()).toHaveLength(1);
    expect(answerCalls()[0]?.body).toEqual({
      question: questionQ,
      lines: [{ path: party.path, line: party.line }],
    });
  });

  it("shows the answer after the reads complete", async () => {
    route.reads = [DONE];
    await draw(questionQ, makeRemote(questionQ, [party]));
    await tick();
    expect(screen.getByText(ANSWER)).toBeInTheDocument();
    expect(screen.getByText("Generated")).toBeInTheDocument();
  });

  it("shows the none message when remote has empty lines", async () => {
    await draw(questionQ, makeRemote(questionQ, []));
    expect(
      screen.getByText("Your notes do not say. Try other words, or add a note."),
    ).toBeInTheDocument();
    expect(answerCalls()).toHaveLength(0);
  });

  it("shows the failed message on a failed answer", async () => {
    route.reads = [read("failed")];
    await draw(questionQ, makeRemote(questionQ, [party]));
    await tick();
    expect(screen.getByText("No answer this time")).toBeInTheDocument();
    expect(screen.getByText("Try again")).toBeInTheDocument();
  });

  it("resets when q changes from one question to another", async () => {
    route.reads = [DONE];
    const { rerender } = await draw(questionQ, makeRemote(questionQ, [party]));
    await tick();
    expect(screen.getByText(ANSWER)).toBeInTheDocument();
    rerender(<FindAnswer q={otherQ} remote={null} />);
    await tick(0);
    expect(screen.queryByText(ANSWER)).not.toBeInTheDocument();
    expect(screen.getByText(WORKING)).toBeInTheDocument();
  });
});
