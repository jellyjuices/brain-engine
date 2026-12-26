import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AskAnswer } from "@/components/ask-answer/ask-answer.tsx";
import { AskTurn } from "@/components/ask-answer/ask-turn.tsx";
import { copy } from "@/content/index.ts";

type Reply = { ok: boolean; status?: number; data?: unknown };

const QUESTION = "What is Sam's shoe size";
const ANSWER = "Sam wears a size 9.";
const FOUND: Reply = {
  ok: true,
  data: {
    hits: [{ path: "people/sam.md", title: "Sam", snippet: ANSWER }],
    lines: [{ path: "people/sam.md", line: 12, date: "2026-11-28" }],
  },
};
const DONE: Reply = {
  ok: true,
  data: { state: "done", answer: ANSWER, cites: ["people/sam.md:12"] },
};
const REFUSED: Reply = { ok: false, status: 409, data: {} };

const route = { ask: FOUND, start: FOUND, sent: [] as string[] };

function fakeApi(path: string): Reply {
  route.sent.push(path);
  if (path === "/api/ask/answer") return route.start;
  return path.startsWith("/api/ask/answer?") ? DONE : route.ask;
}

vi.mock("@/lib/sync/api.ts", () => ({ api: async (path: string) => fakeApi(path) }));

async function pass(ms = 0) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function draw() {
  const onBusy = vi.fn();
  const view = render(<AskTurn question={QUESTION} onBusy={onBusy} />);
  await pass();
  return { onBusy, view };
}

beforeEach(() => {
  vi.useFakeTimers();
  route.ask = FOUND;
  route.start = { ok: true, data: { id: "a1" } };
  route.sent = [];
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("one turn of the Ask page", () => {
  it("shows the question, then the answer, and is busy until then", async () => {
    const { onBusy } = await draw();
    expect(screen.getByText(QUESTION)).toBeInTheDocument();
    expect(onBusy).toHaveBeenLastCalledWith(true);
    await pass(2000);
    expect(screen.getAllByText(ANSWER, { exact: false })).not.toHaveLength(0);
    expect(onBusy).toHaveBeenLastCalledWith(false);
  });

  it("sends a question with no question mark as it is", async () => {
    await draw();
    expect(route.sent).toEqual([`/api/ask?q=${encodeURIComponent(QUESTION)}`, "/api/ask/answer"]);
  });

  it("shows a fact with no date as its source, also when the search has no hit for that note", async () => {
    const birthday = { path: "people/sam.md", line: 12, date: null, title: "Sam" };
    route.ask = {
      ok: true,
      data: { hits: [], lines: [{ ...birthday, text: "Birthday: March 4, 1990" }] },
    };
    await draw();
    await pass(2000);
    expect(screen.getByText("Birthday: March 4, 1990")).toBeInTheDocument();
    expect(screen.queryByText(copy.ask.noAnswer)).not.toBeInTheDocument();
  });

  it("links each source of the answer to its note", () => {
    const source = { path: "people/sam.md", line: 12, date: "2026-11-28", title: "Sam" };
    render(
      <AskAnswer
        view={{ state: "answer", answer: ANSWER, sources: [{ ...source, text: ANSWER }] }}
        onRetry={() => {}}
      />,
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/note/people/sam.md");
  });

  it("says the notes do not say, and starts no answer, when no line was found", async () => {
    route.ask = { ok: true, data: {} };
    const { onBusy } = await draw();
    expect(screen.getByText(copy.ask.noAnswer)).toBeInTheDocument();
    expect(route.sent).toHaveLength(1);
    expect(onBusy).toHaveBeenLastCalledWith(false);
  });

  it("keeps the question after a failure and asks again on Try again", async () => {
    route.start = REFUSED;
    const { onBusy } = await draw();
    expect(screen.getByText(copy.ask.failed)).toBeInTheDocument();
    expect(screen.getByText(QUESTION)).toBeInTheDocument();
    expect(onBusy).toHaveBeenLastCalledWith(false);
    route.sent = [];
    fireEvent.click(screen.getByRole("button", { name: copy.common.tryAgain }));
    await pass();
    expect(route.sent).toContain("/api/ask/answer");
  });

  it("starts nothing new on a redraw with the same question", async () => {
    const { onBusy, view } = await draw();
    route.sent = [];
    view.rerender(<AskTurn question={QUESTION} onBusy={onBusy} />);
    await pass();
    expect(route.sent).toEqual([]);
  });
});
