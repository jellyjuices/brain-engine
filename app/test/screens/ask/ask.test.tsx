import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { AskScreen } from "@/screens/ask/ask.tsx";
import { FolderList } from "@/screens/brain/folder-list.tsx";
import { FindScreen } from "@/screens/find/find.tsx";
import { unlockTestVault } from "../../helpers.ts";

type Reply = { ok: boolean; status?: number; offline?: boolean; data?: unknown };

const SAM = "people/sam-okafor.md";
const ANSWER = "The party is on December 12.";
const FOUND: Reply = {
  ok: true,
  data: {
    hits: [{ path: SAM, title: "Sam Okafor", type: "Person", snippet: ANSWER }],
    lines: [{ path: SAM, line: 12, date: "2026-11-28" }],
  },
};
const DONE: Reply = { ok: true, data: { state: "done", answer: ANSWER, cites: [`${SAM}:12`] } };
const GONE: Reply = { ok: false, offline: true };

const server = {
  jobs: { ok: true } as Reply,
  start: { ok: true, data: { id: "a1" } } as Reply,
  sent: [] as { path: string; body?: unknown }[],
};

function helperIs(helper: string): Reply {
  return { ok: true, data: { helper, jobs: [] } };
}

function answerTo(path: string): Reply {
  if (path === "/api/jobs") return server.jobs;
  if (path === "/api/ask/answer") return server.start;
  if (path.startsWith("/api/ask/answer?")) return DONE;
  return FOUND;
}

vi.mock("@/lib/sync/api.ts", () => ({
  api: async (path: string, options?: { body?: unknown }) => {
    server.sent.push({ path, body: options?.body });
    return answerTo(path);
  },
}));

async function pass(ms = 0) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function draw() {
  history.replaceState(null, "", "/ask");
  render(
    <>
      <AskScreen />
      <Toasts />
    </>,
  );
  await pass();
}

function box() {
  return screen.getByRole("textbox", { name: copy.ask.placeholder });
}

function sendButton() {
  return screen.getByRole("button", { name: copy.ask.send });
}

function typeQuestion(text: string) {
  fireEvent.change(box(), { target: { value: text } });
}

async function ask(text: string) {
  typeQuestion(text);
  fireEvent.click(sendButton());
  await pass();
}

beforeAll(unlockTestVault);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  server.jobs = helperIs("on");
  server.start = { ok: true, data: { id: "a1" } };
  server.sent = [];
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
});

describe("the Ask page", () => {
  it("starts with only the composer, and Ask is off while the box is empty", async () => {
    await draw();
    expect(screen.getByRole("heading", { name: copy.ask.title })).toBeInTheDocument();
    expect(sendButton()).toBeDisabled();
    typeQuestion("  ");
    expect(sendButton()).toBeDisabled();
  });

  it("answers any words, then puts the next question under the last one", async () => {
    await draw();
    const before = box();
    await ask("Sam party");
    expect(screen.getByText("Sam party")).toBeInTheDocument();
    expect(screen.getByText(copy.ask.working)).toBeInTheDocument();
    expect(box()).toBe(before);
    expect(box()).toHaveValue("");
    await pass(2000);
    expect(screen.getByText(ANSWER, { selector: "p" })).toBeInTheDocument();
    await ask("And Ana?");
    const [first, second] = ["Sam party", "And Ana?"].map((q) => screen.getByText(q));
    expect(first!.compareDocumentPosition(second!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(second!.compareDocumentPosition(box())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("does not send a second question while the first is still being answered", async () => {
    await draw();
    await ask("Sam party");
    typeQuestion("And Ana?");
    expect(sendButton()).toBeDisabled();
    fireEvent.keyDown(box(), { key: "Enter" });
    await pass(2000);
    expect(sendButton()).toBeEnabled();
    expect(server.sent.filter((s) => s.path === "/api/ask/answer")).toHaveLength(1);
  });

  it("a failed answer keeps the question, offers Try again and frees the composer", async () => {
    server.start = { ok: false, status: 409, data: {} };
    await draw();
    await ask("Sam party");
    const turn = within(screen.getByText("Sam party").closest("section")!);
    expect(turn.getByText(copy.ask.failed)).toBeInTheDocument();
    server.start = { ok: true, data: { id: "a1" } };
    fireEvent.click(turn.getByRole("button", { name: copy.ask.tryAgain }));
    await pass(2000);
    expect(screen.getByText(ANSWER, { selector: "p" })).toBeInTheDocument();
  });
});

describe("the Ask page with the helper off", () => {
  it.each([
    ["off", helperIs("off")],
    ["not answering", helperIs("not answering")],
    ["out of reach", GONE],
  ])("goes to Find and says so when it is %s", async (_name, jobs) => {
    server.jobs = jobs;
    await draw();
    expect(location.pathname).toBe("/find");
    expect(screen.getByText(copy.ask.askOff)).toBeInTheDocument();
  });

  it("goes to Find when the helper goes off during an answer", async () => {
    await draw();
    server.jobs = helperIs("off");
    await ask("Sam party");
    expect(location.pathname).toBe("/find");
    expect(screen.getByText(copy.ask.askOff)).toBeInTheDocument();
  });

  it("stays when one later read gets no reply", async () => {
    await draw();
    server.jobs = GONE;
    await ask("Sam party");
    await pass(2000);
    expect(location.pathname).toBe("/ask");
    expect(screen.getByText(ANSWER, { selector: "p" })).toBeInTheDocument();
  });
});

describe.each([
  ["Find", FindScreen],
  ["Brain", FolderList],
])("the Ask button on %s", (_name, Screen) => {
  async function drawButton(helper: string) {
    server.jobs = helperIs(helper);
    history.replaceState(null, "", "/brain");
    render(<Screen />);
    await pass();
    return screen.getByRole("button", { name: copy.ask.title });
  }

  it("opens Ask when the helper is on", async () => {
    fireEvent.click(await drawButton("on"));
    expect(location.pathname).toBe("/ask");
  });

  it("is off when the helper is off", async () => {
    expect(await drawButton("off")).toBeDisabled();
  });
});
