import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { showGoalIdea } from "@/lib/sync/goal-ideas.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalsScreen } from "@/screens/goals/goals.tsx";
import { copy } from "@/content/index.ts";
import { tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const FIRST = {
  id: "0a1b2c3d:aaaaaa:0",
  text: "Run a half marathon by next fall",
  note: "journal/2026-11-12-a.md",
  at: "2026-11-12",
};
const SECOND = {
  id: "0a1b2c3d:bbbbbb:0",
  text: "Learn enough Spanish to travel",
  note: "inbox/spanish.md",
  at: "2026-11-19",
};
const words = copy.goals.ideas;

let waiting = [FIRST, SECOND];
let offline = false;

function serve() {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (url === "/api/goals") return Promise.resolve(reply(200, { goals: [] }));
      if (url === "/api/goal-ideas") return Promise.resolve(reply(200, { ideas: waiting }));
      if (url === "/api/goal-ideas/decline") {
        if (offline) return Promise.reject(new TypeError("offline"));
        const { id } = JSON.parse(String(init?.body));
        waiting = waiting.filter((i) => i.id !== id);
        return Promise.resolve(reply(200, { undo_id: "1f2e3d4c" }));
      }
      if (url === "/api/undo") {
        waiting = [FIRST, SECOND];
        return Promise.resolve(reply(200, { line: "Undone" }));
      }
      return Promise.resolve(reply(404, { error: "No" }));
    }),
  );
}

function declined() {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls
    .filter(([url]) => url === "/api/goal-ideas/decline")
    .map(([, init]) => JSON.parse(String(init.body)));
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  clearToasts();
  registerWrites();
  waiting = [FIRST, SECOND];
  offline = false;
  showGoalIdea(FIRST.id);
  showGoalIdea(SECOND.id);
  history.replaceState(null, "", "/goals");
  startRouter();
});

afterEach(async () => {
  await flush();
  await syncNow();
  cleanup();
  stopRouter();
  document.body.style.pointerEvents = "";
  vi.unstubAllGlobals();
});

async function openList() {
  const user = userEvent.setup({ delay: null });
  serve();
  render(
    <>
      <GoalsScreen />
      <Toasts />
    </>,
  );
  await user.click(await screen.findByRole("button", { name: words.see }));
  return user;
}

async function openFirstIdea() {
  const user = await openList();
  await tapWhenReady(user, new RegExp(FIRST.text, "u"));
  return user;
}

function banner() {
  return screen.getByRole("button", { name: words.see }).closest('[role="status"]');
}

describe("Goal ideas on the Goals tab", () => {
  it("shows one banner with the count of waiting ideas", async () => {
    serve();
    render(<GoalsScreen />);
    await screen.findByRole("button", { name: words.see });
    expect(banner()).toHaveTextContent("2 goal ideas");
  });

  it("shows no banner when the helper kept no ideas", async () => {
    waiting = [];
    serve();
    render(<GoalsScreen />);
    await screen.findByText(copy.goals.noGoalsTitle);
    expect(screen.queryByRole("button", { name: words.see })).not.toBeInTheDocument();
  });

  it("shows no banner and no error when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    render(<GoalsScreen />);
    await screen.findByText(copy.goals.offlineTitle);
    expect(screen.queryByRole("button", { name: words.see })).not.toBeInTheDocument();
  });

  it("See lists each idea with where it came from", async () => {
    await openList();
    expect(await screen.findByText(words.fromJournal("Nov 12"))).toBeInTheDocument();
    expect(screen.getByText(words.fromNotes("Nov 19"))).toBeInTheDocument();
  });

  it("Back from an idea returns to the list in the same sheet", async () => {
    const user = await openFirstIdea();
    await user.click(await screen.findByRole("button", { name: copy.common.back }));
    expect(await screen.findByText(SECOND.text)).toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("Make a goal opens the goal builder filled in with the idea", async () => {
    const user = await openFirstIdea();
    await user.click(await screen.findByRole("button", { name: words.makeGoal }));
    await vi.waitFor(() => expect(location.pathname).toBe("/build/goal"));
    const query = new URLSearchParams(location.search);
    expect([query.get("idea"), query.get("text")]).toEqual([FIRST.id, FIRST.text]);
  });

  it("Decline sends the idea, says it is removed, and Undo brings the banner count back", async () => {
    const user = await openFirstIdea();
    await user.click(await screen.findByRole("button", { name: words.decline }));
    expect(await screen.findByText(words.removed)).toBeInTheDocument();
    expect(declined()).toEqual([{ id: FIRST.id }]);
    await user.click(await screen.findByRole("button", { name: copy.common.close }));
    await vi.waitFor(() => expect(banner()).toHaveTextContent("1 goal idea"));
    await user.click(await screen.findByRole("button", { name: /^Undo: /u }));
    await vi.waitFor(() => expect(banner()).toHaveTextContent("2 goal ideas"));
  });

  it("Decline of the last idea closes the sheet, says it is removed and removes the banner", async () => {
    waiting = [FIRST];
    const user = await openFirstIdea();
    await user.click(await screen.findByRole("button", { name: words.decline }));
    expect(await screen.findByText(words.removed)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: words.see })).not.toBeInTheDocument();
  });

  it("Decline while offline waits in the queue and the toast still offers Undo", async () => {
    offline = true;
    const user = await openFirstIdea();
    await user.click(await screen.findByRole("button", { name: words.decline }));
    expect(await screen.findByText(queuedText())).toBeInTheDocument();
    expect(
      await screen.findAllByRole("button", { name: /^Undo: /u, hidden: true }),
    ).not.toHaveLength(0);
    expect((await list()).map((item) => item.kind)).toEqual(["decline-idea"]);
  });
});
