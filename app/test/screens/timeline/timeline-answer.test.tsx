import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { SCREENS } from "@/shell/screens.ts";
import { note, unlockTestVault } from "../../helpers.ts";

type Reply = { ok: boolean; offline?: boolean; status?: number; data?: unknown };

const PATH = "people/sam-okafor.md";
const SAM = note(PATH, "# Notes\n", { type: "Person", title: "Sam Okafor" });
const LINES = [{ date: "2026-12-10", text: "Helper line", path: "a.md", origin: "helper" }];

const route = vi.hoisted(() => ({
  helper: "on",
  notes: [] as unknown[],
  lines: [] as unknown[],
  start: { ok: true, data: { id: "c1" } } as Reply,
  sent: [] as { path: string; body?: unknown }[],
}));

function fakeApi(path: string, opts?: { body?: unknown }): Reply {
  route.sent.push({ path, body: opts?.body });
  if (path === "/api/jobs") return { ok: true, data: { helper: route.helper, jobs: [] } };
  if (path === "/api/changes/answer") return route.start;
  if (path.startsWith("/api/ask/answer?"))
    return {
      ok: true,
      data: { state: "done", answer: "Sam changed plans.", cites: [`${PATH}:1`] },
    };
  return { ok: true, data: { lines: route.lines, since: "", after: 0 } };
}

vi.mock("@/lib/sync/api.ts", () => ({
  api: async (path: string, opts?: { body?: unknown }) => fakeApi(path, opts),
}));
vi.mock("@/hooks/use-notes.ts", () => ({ useNotes: () => route.notes }));

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

function open() {
  history.replaceState(null, "", `/timeline/${PATH}`);
  render(<Host />);
}

function started() {
  return route.sent.filter((s) => s.path === "/api/changes/answer");
}

beforeAll(unlockTestVault);

beforeEach(() => {
  route.helper = "on";
  route.notes = [SAM];
  route.lines = LINES;
  route.start = { ok: true, data: { id: "c1" } };
  route.sent = [];
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("timeline answer", () => {
  it("shows the button and sends nothing until the tap", async () => {
    open();
    expect(await screen.findByRole("button", { name: copy.ask.getAnswer })).toBeInTheDocument();
    expect(started()).toEqual([]);
  });

  it("a tap sends the path, then shows the Generated card without sources", async () => {
    open();
    const button = await screen.findByRole("button", { name: copy.ask.getAnswer });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await act(async () => button.click());
    expect(started()).toEqual([{ path: "/api/changes/answer", body: { path: PATH } }]);
    expect(screen.getByText(copy.ask.working)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(screen.getByText(copy.ask.generated)).toBeInTheDocument();
    expect(screen.queryByText(copy.ask.sources)).toBeNull();
  });

  it("shows no button when the helper is off", async () => {
    route.helper = "off";
    open();
    await screen.findByText("Helper line");
    expect(screen.queryByRole("button", { name: copy.ask.getAnswer })).toBeNull();
  });

  it("shows no button when the helper is not answering", async () => {
    route.helper = "not answering";
    open();
    await screen.findByText("Helper line");
    expect(screen.queryByRole("button", { name: copy.ask.getAnswer })).toBeNull();
  });

  it("shows no button when there are no lines", async () => {
    route.lines = [];
    open();
    await screen.findByText(copy.ask.empty("Sam Okafor"));
    expect(screen.queryByRole("button", { name: copy.ask.getAnswer })).toBeNull();
  });

  it("a failed start offers Try again, which sends the request again", async () => {
    route.start = { ok: false, status: 409 };
    const user = userEvent.setup({ delay: null });
    open();
    await user.click(await screen.findByRole("button", { name: copy.ask.getAnswer }));
    await user.click(await screen.findByRole("button", { name: copy.ask.tryAgain }));
    expect(started()).toHaveLength(2);
  });
});
