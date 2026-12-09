import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupsResponse } from "@shared/groups/index.ts";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { groupsState, resetGroups } from "@/lib/sync/groups.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { capture, groupsServer, journal, splitGroup } from "../../found-helpers.ts";

const SHED = "resources/shed-plan.md";
const TITLE = "Shed plan";
const SHED_SPLIT_ID = "9b2c4d6e";
const CARD = "Pick up a birthday card";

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
      "the helper reads",
      { helper: "on", groups: [shedSplit({ state: "working", items: undefined })] },
      copy.found.reading,
    ],
    [
      "the helper could not read",
      { helper: "on", groups: [shedSplit({ state: "failed", items: undefined })] },
      copy.found.failed,
    ],
    ["that is ready", { helper: "on", groups: [shedSplit()] }, "1 to-do, 1 note"],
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
    groupsServer({ helper: "on", groups: [splitGroup(), shedSplit()] });
    await draw([
      journal(),
      resource(),
      capture("inbox/2026-11-25-card.md", CARD, "2026-11-25T09:00:00Z"),
    ]);
    await screen.findByText(TITLE);

    const order = screen
      .getAllByRole("listitem")
      .map((li) => [CARD, TITLE, "Walk after work"].find((t) => li.textContent?.includes(t)));

    expect(order).toEqual([CARD, TITLE, "Walk after work"]);
  });
});
