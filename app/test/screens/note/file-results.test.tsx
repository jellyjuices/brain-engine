import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupsResponse } from "@shared/groups/index.ts";
import { takeAddRequest } from "@/components/add-panel/add-request.ts";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { groupsState, resetGroups } from "@/lib/sync/groups.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { FileResults } from "@/screens/note/file-results.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { ENRICH_ID, enrichGroup, groupsServer, splitGroup } from "../../found-helpers.ts";

const SHED = "resources/shed-plan.md";
const TITLE = "Shed plan";
const SHED_SPLIT_ID = "9b2c4d6e";

function resource(asks: string[] = ["split"]) {
  return note(SHED, "Build the shed by May. Ask Sam for the trailer.", {
    type: "Note",
    title: TITLE,
    tags: ["reference"],
    meta: { type: "Note", title: TITLE, asks },
  });
}

function shedSplit(over: Parameters<typeof splitGroup>[0] = {}) {
  return splitGroup({ id: SHED_SPLIT_ID, source: { note: SHED, title: TITLE }, ...over });
}

const working = shedSplit({ state: "working", items: undefined });
const failed = shedSplit({ state: "failed", items: undefined });

async function draw(asks?: string[]) {
  const shed = resource(asks);
  render(<FileResults note={shed} notes={[shed]} />);
  await waitFor(() => expect(groupsState().data).not.toBeNull());
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  resetSyncState();
  resetGroups();
  clearToasts();
});

afterEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

describe("the resource page row for each ask", () => {
  it.each([
    ["waits with the helper off", { helper: "off", groups: [] }, copy.found.waits],
    ["reads while it waits its turn", { helper: "on", groups: [] }, copy.found.reading],
    ["reads while the helper works", { helper: "on", groups: [working] }, copy.found.reading],
    ["could not read", { helper: "on", groups: [failed] }, copy.found.failed],
    ["is ready with what it found", { helper: "on", groups: [shedSplit()] }, "1 to-do, 1 note"],
    [
      "stays ready with the helper off",
      { helper: "off", groups: [shedSplit()] },
      "1 to-do, 1 note",
    ],
  ] satisfies [string, GroupsResponse, string][])("%s", async (_case, groups, words) => {
    groupsServer(groups);
    await draw();

    const rows = await screen.findAllByRole("listitem");

    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining(words)]);
  });

  it.each([
    ["split", shedSplit(), /1 to-do, 1 note/, SHED_SPLIT_ID],
    ["enrich", enrichGroup(), /Found 1 note for this resource/, ENRICH_ID],
  ])(
    "a ready %s row says what it found and opens the check screen",
    async (ask, group, name, id) => {
      groupsServer({ helper: "on", groups: [group] });
      await draw([ask]);

      const link = await screen.findByRole("link", { name });

      expect(link).toHaveAttribute("href", `/check/${id}`);
    },
  );

  it("shows Stop only while the helper works on the ask", async () => {
    groupsServer({ helper: "on", groups: [] });
    await draw();

    await screen.findByText(copy.found.reading);

    expect(screen.queryByRole("button", { name: copy.found.stop })).toBeNull();
  });

  it("a resource with no asks shows no rows", async () => {
    groupsServer({ helper: "on", groups: [shedSplit(), enrichGroup()] });
    await draw([]);

    expect(screen.queryAllByRole("listitem")).toEqual([]);
  });
});

describe("the add button of a resource page", () => {
  it("asks for a new to-do that comes from this resource", async () => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [] });
    await draw([]);

    await user.click(await screen.findByRole("button", { name: copy.sort.addFrom(TITLE) }));

    expect(takeAddRequest()).toEqual({ from: SHED });
  });
});

describe("actions on a resource page row", () => {
  it("Try again asks the helper to read the resource again", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [failed] });
    server.on("/api/jobs/retry", () => {
      server.groups({ helper: "on", groups: [working] });
      return Response.json({ job: { id: SHED_SPLIT_ID, state: "waiting" } });
    });
    await draw();

    await user.click(await screen.findByRole("button", { name: new RegExp(copy.found.failed) }));

    expect([server.sent("/api/jobs/retry"), await screen.findByText(copy.found.reading)]).toEqual([
      [{ id: SHED_SPLIT_ID }],
      expect.anything(),
    ]);
  });

  it("Stop stops the job, says so, and the row can be tried again", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [working] });
    server.on("/api/jobs/stop", () => {
      server.groups({ helper: "on", groups: [failed] });
      return Response.json({ job: { id: SHED_SPLIT_ID, state: "failed" } });
    });
    await draw();

    await user.click(await screen.findByRole("button", { name: copy.found.stop }));

    expect([
      server.sent("/api/jobs/stop"),
      toastSnapshot().map((t) => t.message),
      await screen.findByText(copy.found.failed),
    ]).toEqual([[{ id: SHED_SPLIT_ID }], [copy.found.stopped], expect.anything()]);
  });

  it("Stop on a lapsed connection shows the offline toast", async () => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [working] });
    await draw();

    await user.click(await screen.findByRole("button", { name: copy.found.stop }));

    await waitFor(() =>
      expect(toastSnapshot().map((t) => [t.message, t.tone])).toEqual([
        [copy.states.offlineTitle, "error"],
      ]),
    );
  });
});
