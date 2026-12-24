import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAnswer, type AnswerView } from "@/components/ask-answer/use-answer.ts";
import type { AskLine } from "@/lib/notes/server-search.ts";
import {
  askAndStart,
  loadHelperState,
  readAskAnswer,
  startAskAnswer,
  type AnswerState,
  type Started,
} from "@/lib/sync/ask-api.ts";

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
const OUTSIDE = "people/sam-okafor.md:40";
const DONE = read("done", { answer: ANSWER, cites: ["people/sam-okafor.md:12"] });
const ASKED: Started = { id: "a1", lines: [party] };
const FAILED: AnswerView = { state: "failed" };
const MISSED: Reply = { ok: false, offline: true };

function read(state: AnswerState["state"], extra: Partial<AnswerState> = {}): Reply {
  return { ok: true, data: { state, ...extra } };
}

async function started(view: Started) {
  const hook = renderHook(() => useAnswer());
  await act(async () => void hook.result.current.run(async () => view));
  return hook;
}

async function poll(ms = 2000) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

beforeEach(() => {
  vi.useFakeTimers();
  route.reads = [];
  route.sent = [];
  route.jobs = { ok: true, data: { helper: "on", jobs: [] } };
  route.start = { ok: true, data: { id: "a1" } };
});
afterEach(() => vi.useRealTimers());

describe("ask api", () => {
  it.each<[Reply, string]>([
    [{ ok: true, data: { helper: "not answering", jobs: [] } }, "not answering"],
    [{ ok: true, data: { jobs: [] } }, "off"],
    [{ ok: false, offline: true }, "off"],
  ])("reads the helper state from the jobs reply %#", async (jobs, state) => {
    route.jobs = jobs;
    expect(await loadHelperState()).toBe(state);
  });

  it("starts nothing when no lines were found", async () => {
    expect([await startAskAnswer("When is Sam's party?", []), route.sent]).toEqual(["none", []]);
  });

  it("sends only the path and line of the first 60 lines", async () => {
    const lines = Array.from({ length: 65 }, (_, i) => ({ ...party, line: i + 1 }));
    await startAskAnswer("When is Sam's party?", lines);
    expect(route.sent[0]?.body).toEqual({
      question: "When is Sam's party?",
      lines: lines.slice(0, 60).map(({ path, line }) => ({ path, line })),
    });
  });

  it("fails to start when the helper is busy", async () => {
    route.start = { ok: false, offline: false, status: 409, data: {} };
    expect(await startAskAnswer("When is Sam's party?", [party])).toBeNull();
  });

  it("reads the digest and starts with its lines", async () => {
    route.ask = {
      ok: true,
      data: {
        hits: [{ path: party.path, title: "Sam Okafor", snippet: ANSWER }],
        lines: [{ path: party.path, line: 12, date: "2026-11-28" }],
      },
    };
    expect(await askAndStart("When is Sam's party?")).toEqual({ id: "a1", lines: [party] });
  });

  it("gives null when the answer read fails", async () => {
    route.reads = [{ ok: false, offline: true }];
    expect(await readAskAnswer("a1")).toBeNull();
  });
});

describe("useAnswer", () => {
  it.each<[Started, AnswerView]>([
    ["none", { state: "none" }],
    [null, FAILED],
  ])("settles a start of %j at once", async (start, view) => {
    const { result } = await started(start);
    expect(result.current.view).toEqual(view);
  });

  it("stays working while the first read says working", async () => {
    route.reads = [read("working"), DONE];
    const { result } = await started(ASKED);
    await poll();
    expect(result.current.view).toEqual({ state: "working" });
  });

  it("shows the answer with its sources after the second read", async () => {
    route.reads = [read("working"), DONE];
    const { result } = await started(ASKED);
    await poll(4000);
    expect(result.current.view).toEqual({ state: "answer", answer: ANSWER, sources: [party] });
  });

  it("waits for a helper that needs 3 minutes to wake up", async () => {
    const { result } = await started(ASKED);
    await poll(180_000);
    expect(result.current.view).toEqual({ state: "working" });
    route.reads = [DONE];
    await poll();
    expect(result.current.view).toEqual({ state: "answer", answer: ANSWER, sources: [party] });
  });

  it("fails when the helper is still working after the home server gave up", async () => {
    const { result } = await started(ASKED);
    await poll(200_000);
    expect(result.current.view).toEqual(FAILED);
  });

  it("goes on after a missed read", async () => {
    route.reads = [MISSED, MISSED, read("working"), MISSED, DONE];
    const { result } = await started(ASKED);
    await poll(10_000);
    expect(result.current.view).toEqual({ state: "answer", answer: ANSWER, sources: [party] });
  });

  it("fails after 3 missed reads in a row", async () => {
    route.reads = [MISSED, MISSED, MISSED];
    const { result } = await started(ASKED);
    await poll(4000);
    expect(result.current.view).toEqual({ state: "working" });
    await poll();
    expect(result.current.view).toEqual(FAILED);
  });

  it.each<[string, Reply, AnswerView]>([
    ["a cite outside the asked lines", read("done", { answer: ANSWER, cites: [OUTSIDE] }), FAILED],
    ["a done answer with no cites", read("done", { answer: ANSWER, cites: [] }), { state: "none" }],
    ["a failed answer", read("failed"), FAILED],
  ])("settles %s", async (_name, reply, view) => {
    route.reads = [reply];
    const { result } = await started(ASKED);
    await poll();
    expect(result.current.view).toEqual(view);
  });

  it("shows the answer with no sources when the start kept no lines", async () => {
    route.reads = [DONE];
    const { result } = await started({ id: "a1" });
    await poll();
    expect(result.current.view).toEqual({ state: "answer", answer: ANSWER, sources: [] });
  });

  it("stays idle after a reset while a read was due", async () => {
    route.reads = [DONE];
    const { result } = await started(ASKED);
    act(() => result.current.reset());
    await poll();
    expect(result.current.view).toEqual({ state: "idle" });
  });

  it("keeps the newer run when an older run settles later", async () => {
    const { result } = await started(ASKED);
    await act(async () => void result.current.run(async () => "none"));
    route.reads = [DONE];
    await poll();
    expect(result.current.view).toEqual({ state: "none" });
  });

  it("runs the kept start again on retry", async () => {
    const start = vi.fn(async (): Promise<Started> => null);
    const { result } = renderHook(() => useAnswer());
    await act(async () => void result.current.run(start));
    await act(() => result.current.retry());
    expect(start).toHaveBeenCalledTimes(2);
  });

  it("keeps run, retry and reset the same across renders", () => {
    const { result, rerender } = renderHook(() => useAnswer());
    const first = result.current;
    rerender();
    expect([result.current.run, result.current.retry, result.current.reset]).toEqual([
      first.run,
      first.retry,
      first.reset,
    ]);
  });
});
