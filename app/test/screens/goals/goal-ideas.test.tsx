import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { showGoalIdea } from "@/lib/sync/goal-ideas.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalsScreen } from "@/screens/goals/goals.tsx";
import { copy } from "@/content/index.ts";
import { endScreenTest, tapWhenReady, unlockTestVault } from "../../helpers.ts";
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
const MADE = { path: "goals/run-a-half-marathon.md", title: FIRST.text, type: "Goal" };
const words = copy.goals.ideas;
const sheet = copy.goals.addSheet;

let waiting = [FIRST, SECOND];
let offline = false;
let refused = false;

function decline(body: string) {
  if (offline) throw new TypeError("offline");
  const { id } = JSON.parse(body);
  waiting = waiting.filter((i) => i.id !== id);
  return reply(200, { undo_id: "1f2e3d4c" });
}

function undo() {
  waiting = [FIRST, SECOND];
  return reply(200, { line: "Undone" });
}

function notes(body: string) {
  if (!body) return reply(200, { now: "2026-11-20T09:00:00.000Z", notes: [MADE] });
  return refused ? reply(400, { error: "No" }) : reply(200, { path: MADE.path, created: true });
}

const ANSWERS: Record<string, (body: string) => Response> = {
  "/api/goals": () => reply(200, { goals: [], stopped: [] }),
  "/api/goal-ideas": () => reply(200, { ideas: waiting }),
  "/api/goal-ideas/decline": decline,
  "/api/undo": undo,
  "/api/notes": notes,
};

function serve() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const answer = ANSWERS[url.split("?")[0]!];
      return answer ? answer(String(init?.body ?? "")) : reply(404, { error: "No" });
    }),
  );
}

function bodiesTo(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit | undefined,
  ][];
  return calls
    .filter(([url, init]) => url === path && init?.body)
    .map(([, init]) => JSON.parse(String(init?.body)));
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  clearToasts();
  registerWrites();
  waiting = [FIRST, SECOND];
  offline = false;
  refused = false;
  resetSyncState();
  showGoalIdea(FIRST.id);
  showGoalIdea(SECOND.id);
  history.replaceState(null, "", "/goals");
  startRouter();
});

afterEach(async () => {
  stopRouter();
  await endScreenTest();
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

async function openSheetFromIdea() {
  const user = await openFirstIdea();
  await user.click(await screen.findByRole("button", { name: words.makeGoal }));
  const dialog = await screen.findByRole("dialog", { name: sheet.title });
  await vi.waitFor(() => expect(dialog).toHaveStyle({ pointerEvents: "auto" }));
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

  it("Make a goal opens the Add a goal sheet filled in with the idea", async () => {
    await openSheetFromIdea();
    expect(screen.getByRole("textbox", { name: sheet.label })).toHaveValue(FIRST.text);
  });

  it("saving the sheet sends the idea, hides it and opens the new goal", async () => {
    const user = await openSheetFromIdea();
    await user.click(screen.getByRole("button", { name: sheet.button }));
    await vi.waitFor(() => expect(location.pathname).toBe(`/goal/${MADE.path}`));
    expect(bodiesTo("/api/notes")).toEqual([
      { type: "Goal", title: FIRST.text, areas: [], idea: FIRST.id },
    ]);
    await vi.waitFor(() => expect(banner()).toHaveTextContent("1 goal idea"));
  });

  it("leaving the sheet keeps the idea and sends nothing", async () => {
    const user = await openSheetFromIdea();
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(banner()).toHaveTextContent("2 goal ideas");
    expect(bodiesTo("/api/notes")).toEqual([]);
  });

  it("keeps the idea when the home server refuses the goal", async () => {
    refused = true;
    const user = await openSheetFromIdea();
    await user.click(screen.getByRole("button", { name: sheet.button }));
    expect(await screen.findByText(copy.toast.rejected)).toBeInTheDocument();
    expect(banner()).toHaveTextContent("2 goal ideas");
  });

  it("Decline sends the idea, says it is removed, and Undo brings the banner count back", async () => {
    const user = await openFirstIdea();
    await user.click(await screen.findByRole("button", { name: words.decline }));
    expect(await screen.findByText(words.removed)).toBeInTheDocument();
    expect(bodiesTo("/api/goal-ideas/decline")).toEqual([{ id: FIRST.id }]);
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
