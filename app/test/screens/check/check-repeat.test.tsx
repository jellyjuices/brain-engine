import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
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
const LIKE = "Get the trail map from Sam";

function withRepeat() {
  const group = splitGroup();
  const items = group.items!.map((i) =>
    i.id === TODO_ID ? { ...i, check: false, repeat: LIKE } : i,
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
  groupsServer({ helper: "on", groups: [withRepeat()] });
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

describe("check screen, repeats", () => {
  it("shows an item that looks like one you have, unticked, with what it looks like", async () => {
    await open();

    const row = screen.getByRole("button", { name: TODO }).closest("li")!;

    expect([
      within(row).getByText(copy.found.repeat(LIKE)).textContent,
      within(row)
        .getByRole("checkbox", { name: copy.found.keep(TODO) })
        .getAttribute("aria-checked"),
    ]).toEqual([copy.found.repeat(LIKE), "false"]);
  });

  it("ticks a repeat back in when the owner wants it", async () => {
    const user = userEvent.setup({ delay: null });
    await open();

    await user.click(screen.getByRole("checkbox", { name: copy.found.keep(TODO) }));

    expect(screen.getByRole("checkbox", { name: copy.found.keep(TODO) })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
