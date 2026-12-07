import "fake-indexeddb/auto";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupsResponse } from "@shared/groups/index.ts";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { META } from "@/lib/storage/keys.ts";
import { clearStore, getMeta, putNotes } from "@/lib/storage/store.ts";
import { groupsState, resetGroups } from "@/lib/sync/groups.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  answerGroup,
  capture,
  emptyOutbox,
  ENRICH_ID,
  enrichGroup,
  ENTRY,
  groupsServer,
  HEAVY,
  journal,
  splitGroup,
  SPLIT_ID,
} from "../../found-helpers.ts";

const TITLE = "Walk after work";

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  resetGroups();
  clearToasts();
  await clearStore();
  await emptyOutbox();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function draw(notes = [journal()]) {
  await putNotes(notes);
  render(<InboxScreen />);
}

function rowOf(text: string): HTMLElement {
  return screen.getByText(text).closest("li")!;
}

describe("Inbox rows for what the helper reads", () => {
  it.each([
    [
      "a journal entry the helper reads",
      { helper: "on", groups: [splitGroup({ state: "working", items: undefined })] },
      TITLE,
      copy.found.reading,
    ],
    ["a journal entry waiting its turn", { helper: "on", groups: [] }, TITLE, copy.found.reading],
    [
      "an intake answer the helper reads",
      { helper: "on", groups: [answerGroup({ state: "waiting", items: undefined })] },
      HEAVY,
      copy.found.reading,
    ],
    [
      "a journal entry the helper could not read",
      { helper: "on", groups: [splitGroup({ state: "failed", items: undefined })] },
      TITLE,
      copy.found.failed,
    ],
    ["a journal entry with the helper off", { helper: "off", groups: [] }, TITLE, copy.found.waits],
    ["a ready journal entry", { helper: "on", groups: [splitGroup()] }, TITLE, "1 to-do, 1 note"],
    [
      "a ready answer",
      { helper: "on", groups: [answerGroup()] },
      HEAVY,
      "1 to-do, 1 note, 1 goal idea",
    ],
    [
      "a ready answer after the helper was turned off",
      { helper: "off", groups: [answerGroup()] },
      HEAVY,
      "1 to-do, 1 note, 1 goal idea",
    ],
    [
      "a journal entry the helper was reading when it was turned off",
      { helper: "off", groups: [splitGroup({ state: "working", items: undefined })] },
      TITLE,
      copy.found.waits,
    ],
  ] satisfies [string, GroupsResponse, string, string][])(
    "shows %s with its own words",
    async (_case, groups, title, words) => {
      groupsServer(groups);
      await draw();
      await waitFor(() => expect(groupsState().data).not.toBeNull());

      await waitFor(() => expect(rowOf(title)).toHaveTextContent(words));
    },
  );

  it("shows a ready enrich group as a row for the resource that opens the check screen", async () => {
    groupsServer({ helper: "on", groups: [enrichGroup()] });
    await draw();

    const link = await screen.findByRole("link", { name: /Found 1 note for this resource/ });

    expect([link.textContent, link.getAttribute("href")]).toEqual([
      "Shed planFound 1 note for this resource",
      `/check/${ENRICH_ID}`,
    ]);
  });

  it("shows no row for an enrich group that found nothing", async () => {
    groupsServer({ helper: "on", groups: [enrichGroup({ items: [] })] });
    await draw([
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    await screen.findByText("Pick up a birthday card");

    expect(screen.queryByText("Shed plan")).toBeNull();
  });

  it("marks a reading row busy, with no state dot", async () => {
    groupsServer({ helper: "on", groups: [splitGroup({ state: "working", items: undefined })] });
    await draw();

    const row = await screen.findByText(copy.found.reading);

    expect([
      row.closest("[aria-busy]") !== null,
      screen.queryByRole("img", { name: copy.found.ready }),
    ]).toEqual([true, null]);
  });

  it("gives a ready row the green dot and opens the check screen", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await draw();

    const link = await screen.findByRole("link", { name: /1 to-do, 1 note/ });

    expect([
      link.getAttribute("href"),
      within(link).getByRole("img").getAttribute("aria-label"),
    ]).toEqual([`/check/${SPLIT_ID}`, copy.found.ready]);
  });

  it("with the helper off, a journal row opens the entry", async () => {
    groupsServer({ helper: "off", groups: [] });
    await draw();

    const link = await screen.findByRole("link", { name: /Waits for a helper/ });

    expect(link).toHaveAttribute("href", `/note/${ENTRY}`);
  });

  it("shows no row when the helper found nothing", async () => {
    groupsServer({ helper: "on", groups: [splitGroup({ items: [] })] });
    await draw([
      journal(),
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    await screen.findByText("Pick up a birthday card");

    await waitFor(() => expect(screen.queryByText(TITLE)).toBeNull());
  });

  it("with the helper off, an answer still waiting shows no row", async () => {
    groupsServer({ helper: "off", groups: [answerGroup({ state: "waiting", items: undefined })] });
    await draw([
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);
    await waitFor(() => expect(groupsState().data).not.toBeNull());

    await screen.findByText("Pick up a birthday card");

    expect(screen.queryByText(HEAVY)).toBeNull();
  });

  it("puts rows newest first across captures, answers and journal entries", async () => {
    groupsServer({ helper: "on", groups: [answerGroup(), splitGroup()] });
    await draw([
      journal(),
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);
    await screen.findByText(HEAVY);

    const titles = screen.getAllByRole("listitem").map((li) => li.textContent);

    expect(
      titles.map((t) => [t?.includes("birthday card"), t?.includes(HEAVY), t?.includes(TITLE)]),
    ).toEqual([
      [true, false, false],
      [false, true, false],
      [false, false, true],
    ]);
  });

  it("shows the last known rows with no signal", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await draw();
    await screen.findByText("1 to-do, 1 note");
    await waitFor(async () => expect(await getMeta(META.groups)).toBeDefined());
    cleanup();
    resetGroups();
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));

    render(<InboxScreen />);

    expect(await screen.findByText("1 to-do, 1 note")).toBeVisible();
  });
});

describe("reading rows ask again", () => {
  it("asks every 5 s while a row reads, keeps the row in place when it turns ready, then stops", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const server = groupsServer({
      helper: "on",
      groups: [answerGroup(), splitGroup({ state: "working", items: undefined })],
    });
    await draw([
      journal(),
      capture("inbox/2026-11-22-card.md", "Pick up a birthday card", "2026-11-22T09:00:00Z"),
    ]);
    await screen.findByText(copy.found.reading);
    server.groups({ helper: "on", groups: [answerGroup(), splitGroup()] });

    await act(() => vi.advanceTimersByTimeAsync(5000));
    await screen.findByText("1 to-do, 1 note");
    await act(() => vi.advanceTimersByTimeAsync(15000));

    const order = screen.getAllByRole("listitem").map((li) => li.textContent?.includes(TITLE));
    expect([server.sent("/api/groups").length, order]).toEqual([2, [false, true, false]]);
  });

  it("stops asking once Inbox closes", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const server = groupsServer({
      helper: "on",
      groups: [splitGroup({ state: "working", items: undefined })],
    });
    await draw();
    await screen.findByText(copy.found.reading);
    await waitFor(() => expect(server.sent("/api/groups")).toHaveLength(1));

    cleanup();
    await act(() => vi.advanceTimersByTimeAsync(15000));

    expect(server.sent("/api/groups")).toHaveLength(1);
  });
});

describe("tapping a row that could not be read", () => {
  it("asks the helper to read it again and the row reads", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({
      helper: "on",
      groups: [splitGroup({ state: "failed", items: undefined })],
    });
    server.on("/api/jobs/retry", () => {
      server.groups({ helper: "on", groups: [splitGroup({ state: "waiting", items: undefined })] });
      return Response.json({ job: { id: SPLIT_ID, state: "waiting" } });
    });
    await draw();

    await user.click(await screen.findByRole("button", { name: new RegExp(copy.found.failed) }));

    expect([server.sent("/api/jobs/retry"), await screen.findByText(copy.found.reading)]).toEqual([
      [{ id: SPLIT_ID }],
      expect.anything(),
    ]);
  });

  it("says the helper is not running when it is not answering", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({
      helper: "not answering",
      groups: [splitGroup({ state: "failed", items: undefined })],
    });
    server.on("/api/jobs/retry", () => Response.json({ job: { id: SPLIT_ID, state: "waiting" } }));
    await draw();

    await user.click(await screen.findByRole("button", { name: new RegExp(copy.found.failed) }));

    await waitFor(() =>
      expect(toastSnapshot().map((t) => [t.message, t.tone])).toEqual([
        [copy.found.notRunning, "error"],
      ]),
    );
  });
});

describe("the row for older answers", () => {
  it("asks the helper to read them, and each becomes a reading row", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [], older: 4 });
    server.on("/api/groups/queue", () => {
      server.groups({
        helper: "on",
        groups: [answerGroup({ state: "waiting", items: undefined })],
      });
      return Response.json({ helper: "on", queued: 4 });
    });
    await draw([
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    await user.click(await screen.findByRole("button", { name: copy.found.older(4) }));

    expect([server.sent("/api/groups/queue"), await screen.findByText(copy.found.reading)]).toEqual(
      [[{}], expect.anything()],
    );
  });

  it("is not shown with the helper off", async () => {
    groupsServer({ helper: "off", groups: [], older: 4 });
    await draw();

    await screen.findByText(copy.found.waits);

    expect(screen.queryByText(copy.found.older(4))).toBeNull();
  });
});
