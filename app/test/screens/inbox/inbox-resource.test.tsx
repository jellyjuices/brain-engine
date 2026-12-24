import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupsResponse } from "@shared/groups/index.ts";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { groupsState, resetGroups } from "@/lib/sync/groups.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { copy } from "@/content/index.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import {
  answerGroup,
  capture,
  groupsServer,
  HEAVY,
  journal,
  splitGroup,
} from "../../found-helpers.ts";

const SHED = "resources/shed-plan.md";
const TITLE = "Shed plan";
const SHED_SPLIT_ID = "9b2c4d6e";
const CARD = "Pick up a birthday card";
const WAX = "Wax the chain";
const wax = capture("inbox/2026-12-04-wax-the-chain.md", WAX, "2026-12-04");
const bike = capture("inbox/2026-12-03-call-the-bike-shop.md", "Call the bike shop", "2026-12-03");
const cottage = capture("inbox/2026-11-05-ask-chantal.md", "Ask Chantal", "2026-11-05");

function resource(asks: string[] = ["split"]) {
  return note(SHED, "Build the shed by May. Ask Sam for the trailer.", {
    type: "Note",
    title: TITLE,
    tags: ["reference"],
    modified: "2026-11-24T12:00:00Z",
    meta: { type: "Note", title: TITLE, asks },
  });
}

function shedSplit(over: Parameters<typeof splitGroup>[0] = {}) {
  return splitGroup({
    id: SHED_SPLIT_ID,
    source: { note: SHED, title: TITLE },
    made: "2026-11-24T12:00:30",
    ...over,
  });
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  resetGroups();
  await clearStore();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function draw(notes = [resource()]) {
  await putNotes(notes);
  render(<InboxScreen />);
}

function rowOf(text: string): HTMLElement {
  return screen.getByText(text).closest("li")!;
}

describe("Inbox rows for a resource to break up", () => {
  it.each([
    ["with the helper off", { helper: "off", groups: [] }, copy.found.waits],
    ["waiting its turn", { helper: "on", groups: [] }, copy.found.reading],
    [
      "the helper could not read",
      { helper: "on", groups: [shedSplit({ state: "failed", items: undefined })] },
      copy.found.failed,
    ],
    [
      "that is ready after the helper was turned off",
      { helper: "off", groups: [shedSplit()] },
      "1 to-do, 1 note",
    ],
  ] satisfies [string, GroupsResponse, string][])(
    "shows a resource %s with its own words",
    async (_case, groups, words) => {
      groupsServer(groups);
      await draw();
      await waitFor(() => expect(groupsState().data).not.toBeNull());

      await waitFor(() => expect(rowOf(TITLE)).toHaveTextContent(words));
    },
  );

  it("with the helper off, the row opens the resource", async () => {
    groupsServer({ helper: "off", groups: [] });
    await draw();

    const link = await screen.findByRole("link", { name: new RegExp(copy.found.waits) });

    expect(link).toHaveAttribute("href", `/note/${SHED}`);
  });

  it("a ready row says what was found and opens the check screen", async () => {
    groupsServer({ helper: "on", groups: [shedSplit()] });
    await draw();

    const link = await screen.findByRole("link", { name: /1 to-do, 1 note/ });

    expect([link.textContent, link.getAttribute("href")]).toEqual([
      `${TITLE}1 to-do, 1 note`,
      `/check/${SHED_SPLIT_ID}`,
    ]);
  });

  it("shows no row for a resource with no break-up ask", async () => {
    groupsServer({ helper: "on", groups: [] });
    await draw([
      resource(["enrich"]),
      capture("inbox/2026-11-25-card.md", CARD, "2026-11-25T09:00:00Z"),
    ]);

    await screen.findByText(CARD);

    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it("puts the resource row newest first among captures and journal entries", async () => {
    groupsServer({ helper: "on", groups: [answerGroup(), splitGroup(), shedSplit()] });
    await draw([
      journal(),
      resource(),
      capture("inbox/2026-11-25-card.md", CARD, "2026-11-25T09:00:00Z"),
    ]);
    await screen.findByText(HEAVY);

    const order = screen
      .getAllByRole("listitem")
      .map((li) =>
        [CARD, TITLE, HEAVY, "Walk after work"].find((t) => li.textContent?.includes(t)),
      );

    expect(order).toEqual([CARD, HEAVY, TITLE, "Walk after work"]);
  });
});

describe("inbox day groups", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 4, 12));
    await putNotes([wax, bike, cottage]);
  });

  it("rows sit under day headers, newest day first", async () => {
    render(<InboxScreen />);

    await screen.findByText(WAX);

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Today",
      "Yesterday",
      niceDate("2026-11-05"),
    ]);

    expect(
      within(screen.getByText(WAX).closest("li")!).queryByText(/Today|Yesterday|2026-12-04/),
    ).toBeNull();
  });
});
