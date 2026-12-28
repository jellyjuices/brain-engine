import "fake-indexeddb/auto";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Group } from "@shared/groups/index.ts";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { keepFound } from "@/lib/flows/inbox/found-flow.ts";
import {
  checkItems,
  freshDraft,
  movedTo,
  toggled,
  type CheckDraft,
} from "@/lib/notes/found-check.ts";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { groupsState, loadGroups, resetGroups } from "@/lib/sync/groups.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { onRefusal } from "@/lib/sync/refusal-words.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../../helpers.ts";
import {
  answerGroup,
  FACT_ID,
  groupsServer,
  home,
  journal,
  money,
  park,
  sam,
  splitGroup,
  SPLIT_ID,
  TODO_ID,
} from "../../../found-helpers.ts";

const STALE = "The helper read this again since you opened it. Look again.";
const notes = [journal(), sam, park, money, home];
let told: string[] = [];

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  resetSyncState();
  resetGroups();
  clearToasts();
  await clearStore();
  await putNotes(notes);
  told = [];
  onRefusal((text) => told.push(text));
});

afterEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

function fourPlaces(): Group {
  const into = [money, home, sam, park];
  return splitGroup({
    items: into.map((n, i) => ({
      id: `f${i}0a1b2c`,
      kind: "todo",
      text: `Sort the ${n.title} papers`,
      into: n.path,
      subject: n.title,
      check: false,
      from: "Papers everywhere.",
    })),
  });
}

async function keep(group: Group, draft: CheckDraft = freshDraft(group.run)) {
  await loadGroups();
  await keepFound(group, draft, checkItems(group, draft, notes));
}

function toasts() {
  return toastSnapshot().map((t) => [t.message, t.actions.map((a) => a.label)]);
}

describe("the toast after the add button", () => {
  it.each([
    ["a journal entry", splitGroup(), freshDraft(1), "Added to Sam and Riverside Park"],
    ["an answer with a goal idea", answerGroup(), freshDraft(1), "Added to Money, Home and Goals"],
    ["four subjects", fourPlaces(), freshDraft(1), "Added to Money, Home and 2 more"],
  ])("names where %s went, with Undo", async (_case, group, draft, words) => {
    const server = groupsServer({ helper: "on", groups: [group] });
    server.on("/api/groups/keep", () => {
      server.groups({ helper: "on", groups: [] });
      return Response.json({ group: group.id, kept: 2, goal_ideas: [], undo_id: "9d2f" });
    });

    await keep(group, draft);

    expect(toasts()).toEqual([[words, [copy.common.undo]]]);
  });

  it("says nothing was added, with no Undo, and sends no kept ids", async () => {
    const group = splitGroup();
    const server = groupsServer({ helper: "on", groups: [group] });
    server.on("/api/groups/keep", () => {
      server.groups({ helper: "on", groups: [] });
      return Response.json({ group: SPLIT_ID, kept: 0, goal_ideas: [], undo_id: "9d2f" });
    });

    await keep(group, toggled(toggled(freshDraft(1), TODO_ID), FACT_ID));

    expect([toasts(), server.sent("/api/groups/keep")]).toEqual([
      [[copy.found.nothingAdded, []]],
      [{ id: SPLIT_ID, run: 1, keep: [], into: {} }],
    ]);
  });
});

describe("a keep into a subject added from the picker", () => {
  it("sends the new subject with its item and names it in the toast", async () => {
    const group = splitGroup();
    const server = groupsServer({ helper: "on", groups: [group] });
    server.on("/api/groups/keep", () => {
      server.groups({ helper: "on", groups: [] });
      return Response.json({ group: SPLIT_ID, kept: 2, goal_ideas: [], undo_id: "9d2f" });
    });
    const draft = movedTo(freshDraft(1), TODO_ID, { type: "Group", name: "Cedar Club" });

    await keep(group, draft);

    expect([server.sent("/api/groups/keep"), toasts()[0]?.[0]]).toEqual([
      [
        {
          id: SPLIT_ID,
          run: 1,
          keep: [TODO_ID, FACT_ID],
          into: {},
          new: { [TODO_ID]: { type: "Group", name: "Cedar Club" } },
        },
      ],
      "Added to Cedar Club and Riverside Park",
    ]);
  });
});

describe("a keep the home server refuses", () => {
  it("shows the server's words, leaves nothing in the outbox and loads the group again", async () => {
    const server = groupsServer({ helper: "on", groups: [splitGroup()] });
    server.on("/api/groups/keep", () => {
      server.groups({ helper: "on", groups: [splitGroup({ run: 2 })] });
      return Response.json({ error: STALE }, { status: 409 });
    });

    await keep(splitGroup());

    const { data, closed } = groupsState();
    expect([
      toastSnapshot().map((t) => [t.message, t.tone]),
      await list(),
      data?.groups.map((g) => g.run),
      closed.size,
      told,
    ]).toEqual([[[STALE, "error"]], [], [2], 0, []]);
  });

  it("refused on a later flush, tells the server's words once and leaves nothing waiting", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await loadGroups();
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
    await keepFound(splitGroup(), freshDraft(1), checkItems(splitGroup(), freshDraft(1), notes));
    groupsServer({ helper: "on", groups: [splitGroup({ run: 2 })] }).on("/api/groups/keep", () =>
      Response.json({ error: STALE }, { status: 409 }),
    );

    await flush();
    await flush();

    expect([told, await list()]).toEqual([[STALE], []]);
  });
});

describe("Undo after a keep", () => {
  it("asks the home server to undo, and the row comes back ready", async () => {
    const server = groupsServer({ helper: "on", groups: [splitGroup()] });
    server.on("/api/groups/keep", () => {
      server.groups({ helper: "on", groups: [] });
      return Response.json({ group: SPLIT_ID, kept: 2, goal_ideas: [], undo_id: "9d2f" });
    });
    server.on("/api/undo", () => {
      server.groups({ helper: "on", groups: [splitGroup()] });
      return Response.json({ undone: true });
    });
    render(<InboxScreen />);
    await screen.findByText("1 to-do, 1 note");
    await act(() => keep(splitGroup()));
    await waitFor(() => expect(screen.queryByText("1 to-do, 1 note")).toBeNull());

    act(() => toastSnapshot()[0]?.actions[0]?.onClick());

    expect(await screen.findByText("1 to-do, 1 note")).toBeVisible();
    expect(server.sent("/api/undo")).toEqual([{ id: "9d2f" }]);
  });

  it("offline, the row leaves at once and Undo cancels the waiting keep", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });
    render(<InboxScreen />);
    await screen.findByText("1 to-do, 1 note");
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
    await act(() =>
      keepFound(splitGroup(), freshDraft(1), checkItems(splitGroup(), freshDraft(1), notes)),
    );
    await waitFor(() => expect(screen.queryByText("1 to-do, 1 note")).toBeNull());

    act(() => toastSnapshot()[0]?.actions[0]?.onClick());

    expect(await screen.findByText("1 to-do, 1 note")).toBeVisible();
    expect(await list()).toEqual([]);
  });
});

describe("new subject made while sorting", () => {
  it("is offered to the next pick and never made twice", async () => {
    const { pickFoundSubject } = await import("@/lib/flows/inbox/found-flow.ts");
    const { resetPending } = await import("@/lib/notes/pending-subjects.ts");
    const picker = await import("@/components/picker-sheet/subject-picker-sheet.tsx");
    resetPending();
    const spy = vi
      .spyOn(picker, "pickSortSubject")
      .mockResolvedValueOnce({ type: "Topic", name: "Fanfiction" })
      .mockResolvedValueOnce(null);
    const first = await pickFoundSubject(notes);
    expect(first).toEqual({ type: "Topic", name: "Fanfiction" });
    await pickFoundSubject(notes);
    expect(spy.mock.calls[1]?.[1]).toEqual([{ type: "Topic", name: "Fanfiction" }]);
    spy.mockRestore();
  });
});
