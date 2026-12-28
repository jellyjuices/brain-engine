import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { FindScreen } from "@/screens/find/find.tsx";
import { note, unlockTestVault } from "../../helpers.ts";

type Reply = { ok: boolean; status?: number; offline?: boolean; data?: unknown };

const SHED = "projects/garden-shed.md";
const TEXT = "Buy cedar boards at the yard";
const ANSWER = "You planned to buy cedar boards.";
const FOUND: Reply = {
  ok: true,
  data: {
    hits: [{ path: SHED, title: "Garden shed", type: "Project", snippet: TEXT }],
    lines: [{ path: SHED, line: 3, date: "2026-11-28" }],
  },
};
const WORKING: Reply = { ok: true, data: { state: "working" } };
const DONE: Reply = { ok: true, data: { state: "done", answer: ANSWER, cites: [`${SHED}:3`] } };
const BUSY: Reply = { ok: false, status: 409, data: {} };

const server = {
  helper: "on",
  found: FOUND,
  start: { ok: true, data: { id: "a1" } } as Reply,
  read: DONE,
  sent: [] as { path: string; body?: unknown }[],
};

function answerTo(path: string): Reply {
  if (path === "/api/jobs") return { ok: true, data: { helper: server.helper, jobs: [] } };
  if (path === "/api/ask/answer") return server.start;
  if (path.startsWith("/api/ask/answer?")) return server.read;
  if (path.startsWith("/api/ask?")) return server.found;
  return { ok: true, data: { hits: [] } };
}

vi.mock("@/lib/sync/api.ts", () => ({
  api: async (path: string, options?: { body?: unknown }) => {
    server.sent.push({ path, body: options?.body });
    return answerTo(path);
  },
}));

function starts() {
  return server.sent.filter((s) => s.path === "/api/ask/answer").map((s) => s.body);
}

async function pass(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function find(q: string) {
  history.replaceState(null, "", "/find");
  render(<FindScreen />);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
  type(q);
  await screen.findAllByRole("link");
}

function type(q: string) {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: q } });
}

async function linesIn() {
  await pass(400);
}

async function settled() {
  await linesIn();
  await pass(800);
}

async function nextRead() {
  await pass(2000);
}

function shedRow() {
  return screen.getAllByRole("link", { name: /Garden shed/ })[0];
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  server.helper = "on";
  server.found = FOUND;
  server.start = { ok: true, data: { id: "a1" } };
  server.read = DONE;
  server.sent = [];
  await clearStore();
  await putNotes([
    note(SHED, `# Plan\n\n- [ ] ${TEXT}\n`, { title: "Garden shed", type: "Project" }),
  ]);
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe("the Generated answer in Find", () => {
  it("starts by itself, once, and shows the answer and the lines it came from", async () => {
    server.read = WORKING;
    await find("what is cedar");
    await linesIn();
    expect(screen.getByText(copy.ask.working)).toBeInTheDocument();
    await pass(800);
    expect(starts()).toEqual([{ question: "what is cedar", lines: [{ path: SHED, line: 3 }] }]);
    await nextRead();
    expect(screen.getByText(copy.ask.working)).toBeInTheDocument();
    server.read = DONE;
    await nextRead();
    expect(screen.getByText(ANSWER)).toBeInTheDocument();
    expect(screen.getByText(copy.ask.generated)).toBeInTheDocument();
    const sources = within(screen.getByText(ANSWER).closest("section")!);
    expect(sources.getByRole("link")).toHaveAttribute("href", `/note/${SHED}`);
    await pass(5000);
    expect(starts()).toHaveLength(1);
  });

  it("keeps the answer when the notes change", async () => {
    await find("what is cedar");
    await settled();
    await nextRead();
    await act(() => putNotes([note("topics/oak.md", "Oak.", { title: "Oak", type: "Topic" })]));
    await settled();
    expect(screen.getByText(ANSWER)).toBeInTheDocument();
    expect(starts()).toHaveLength(1);
  });

  it("starts only for the last question when the owner types on", async () => {
    await find("what is cedar");
    await linesIn();
    type("what is cedar for");
    await settled();
    expect(starts()).toEqual([expect.objectContaining({ question: "what is cedar for" })]);
  });

  it("goes away when the words are no longer a question", async () => {
    await find("what is cedar");
    await settled();
    await nextRead();
    expect(screen.getByText(copy.ask.generated)).toBeInTheDocument();
    type("cedar");
    await settled();
    expect(screen.queryByText(copy.ask.generated)).toBeNull();
    expect(shedRow()).toBeInTheDocument();
  });

  it("a failure leaves the results, and Try again asks again", async () => {
    server.start = BUSY;
    await find("what is cedar");
    await settled();
    expect(screen.getByText(copy.ask.failed)).toBeInTheDocument();
    expect(shedRow()).toHaveAttribute("href", `/note/${SHED}`);
    fireEvent.click(screen.getByRole("button", { name: copy.ask.tryAgain }));
    await pass(0);
    expect(starts()).toHaveLength(2);
  });

  it("says the notes do not say when no line was found, and asks no model", async () => {
    server.found = { ok: true, data: { hits: [], lines: [] } };
    await find("what is cedar");
    await settled();
    expect(screen.getByText(copy.ask.noAnswer)).toBeInTheDocument();
    expect(starts()).toEqual([]);
  });

  it("never starts for a plain search", async () => {
    await find("cedar");
    await settled();
    expect(starts()).toEqual([]);
    expect(screen.queryByText(copy.ask.working)).toBeNull();
  });
});

describe("Find with the helper off", () => {
  it.each(["off", "not answering"])(
    "says so for a question and shows the notes when it is %s",
    async (helper) => {
      server.helper = helper;
      await find("what is cedar");
      await settled();
      expect(screen.getByText(copy.ask.findOff)).toBeInTheDocument();
      expect(shedRow()).toBeInTheDocument();
      expect(starts()).toEqual([]);
    },
  );

  it("does not say so for a plain search", async () => {
    server.helper = "off";
    await find("cedar");
    await settled();
    expect(screen.queryByText(copy.ask.findOff)).toBeNull();
  });
});
