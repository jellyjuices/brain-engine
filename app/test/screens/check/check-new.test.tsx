import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { CheckScreen } from "@/screens/check/check.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  groupsServer,
  home,
  journal,
  money,
  park,
  sam,
  splitGroup,
  SPLIT_ID,
  TODO_ID,
} from "../../found-helpers.ts";

const TODO = "Ask Sam for the trail map";

function withNewSubject() {
  const group = splitGroup();
  const items = group.items!.map((i) =>
    i.id === TODO_ID
      ? { ...i, into: undefined, subject: undefined, new: { type: "Topic", name: "Trail maps" } }
      : i,
  );
  return { ...group, items };
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  localStorage.clear();
  resetGroups();
  clearToasts();
  await clearStore();
  await putNotes([journal(), sam, park, money, home]);
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function open() {
  history.replaceState(null, "", `/check/${SPLIT_ID}`);
  render(<CheckScreen />);
  await screen.findByText(/^Found in/);
}

describe("check screen, new subjects and read again", () => {
  it("shows a subject the helper proposes as new", async () => {
    groupsServer({ helper: "on", groups: [withNewSubject()] });
    await open();

    const row = screen.getByRole("button", { name: TODO }).closest("li")!;

    expect(within(row).getByText(copy.found.newSubject("Trail maps"))).toBeVisible();
  });

  it("says plainly when the helper is not sure where an item goes", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await open();

    const row = screen.getByRole("button", { name: TODO }).closest("li")!;

    expect(within(row).getByText(copy.found.unsure)).toBeVisible();
  });

  it("read again asks the home server to read the source again", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [splitGroup()] });
    server.on("/api/jobs/retry", () => Response.json({ job: { id: SPLIT_ID, state: "waiting" } }));
    await open();

    await user.click(screen.getByRole("button", { name: copy.found.readAgain }));

    await waitFor(() => expect(server.sent("/api/jobs/retry")).toEqual([{ id: SPLIT_ID }]));
  });
});
