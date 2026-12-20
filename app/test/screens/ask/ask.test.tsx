import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useRoute } from "@/hooks/use-route.ts";
import { SCREENS } from "@/shell/screens.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";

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

const route = { helper: "on", sent: [] as string[] };

function fakeApi(path: string): Reply {
  route.sent.push(path);
  if (path === "/api/jobs") return { ok: true, data: { helper: route.helper, jobs: [] } };
  if (path === "/api/ask/answer") return { ok: true, data: { id: "a1" } };
  return path.startsWith("/api/ask/answer?") ? DONE : FOUND;
}

const mocks = vi.hoisted(() => ({ go: vi.fn(), toast: vi.fn() }));

vi.mock("@/lib/sync/api.ts", () => ({ api: async (path: string) => fakeApi(path) }));
vi.mock("@/lib/platform/router.ts", async (original) => ({
  ...(await original<typeof import("@/lib/platform/router.ts")>()),
  go: mocks.go,
}));
vi.mock("@/components/toast/toast-store.ts", async (original) => ({
  ...(await original<typeof import("@/components/toast/toast-store.ts")>()),
  toast: mocks.toast,
}));

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

async function pass(ms = 0) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function draw() {
  history.replaceState(null, "", "/ask");
  render(<Host />);
  await pass();
}

function box() {
  return screen.getByRole("textbox", { name: copy.ask.placeholder });
}

function sendButton() {
  return screen.getByRole("button", { name: copy.ask.send });
}

beforeAll(unlockTestVault);

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  route.helper = "on";
  route.sent = [];
  mocks.go.mockClear();
  mocks.toast.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the Ask page", () => {
  it("shows an empty box and a disabled button before the first question", async () => {
    await draw();
    expect(box()).toHaveValue("");
    expect(sendButton()).toBeDisabled();
    expect(screen.queryByText(QUESTION)).toBeNull();
  });

  it("sends a question without a question mark and shows its answer after 2 s", async () => {
    await draw();
    await userEvent.type(box(), `${QUESTION}{Enter}`);
    await pass();
    expect(screen.getByText(QUESTION)).toBeInTheDocument();
    expect(box()).toHaveValue("");
    await pass(2000);
    expect(screen.getByText(ANSWER)).toBeInTheDocument();
  });

  it("puts a second question under the first and keeps the first answer", async () => {
    await draw();
    await userEvent.type(box(), `${QUESTION}{Enter}`);
    await pass(2000);
    await userEvent.type(box(), `Where does Sam live{Enter}`);
    await pass(2000);
    expect(screen.getByText(QUESTION)).toBeInTheDocument();
    expect(screen.getByText("Where does Sam live")).toBeInTheDocument();
    expect(screen.getAllByText(ANSWER)).toHaveLength(2);
  });

  it("disables the Ask button while an answer works", async () => {
    await draw();
    await userEvent.type(box(), `${QUESTION}{Enter}`);
    await pass();
    await userEvent.type(box(), "Another one");
    expect(sendButton()).toBeDisabled();
  });

  it.each(["off", "not answering"])(
    "shows the toast and goes to Find when the helper is %s",
    async (helper) => {
      route.helper = helper;
      await draw();
      expect(mocks.toast).toHaveBeenCalledWith(copy.ask.askOff, { tone: "error" });
      expect(mocks.go).toHaveBeenCalledWith("/find");
    },
  );
});
