import "fake-indexeddb/auto";
import { cleanup, screen } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { fixture, note, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { openAddBox } from "./add-box.tsx";

const queueInbox = vi.fn(async (..._args: unknown[]) => ({
  id: "c0ffee02",
  kind: "inbox",
  payload: {},
  created_at: "2026-11-19T10:00:00",
}));
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/lib/flows/save/save-flow.ts", () => ({
  saveFlow: async (write: () => unknown) => {
    write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueInbox: (...args: unknown[]) => queueInbox(...args),
}));

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  queueInbox.mockClear();
  await clearStore();
  await putNotes([...fixture(), note("areas/money.md", "", { title: "Money", tags: ["money"] })]);
});

async function save(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Save" }));
  return queueInbox.mock.calls[0]?.[0];
}

describe("rich formatting in the add box", () => {
  it.each([
    ["Bold", "Call **mom** now"],
    ["Italic", "Call _mom_ now"],
  ])("%s on a selection shows no marks but saves them", async (label, saved) => {
    const { user, box } = await openAddBox("To-do", "Call mom now");
    selectEditable(box, 5, 8);
    await user.click(screen.getByRole("button", { name: label }));
    expect(box.textContent).toBe("Call mom now");
    expect(await save(user)).toBe(saved);
  });

  it("Bold on an empty spot makes the next typed words bold", async () => {
    const { user, box } = await openAddBox("To-do", "Call ");
    await user.click(screen.getByRole("button", { name: "Bold" }));
    typeInto(box, "Call mom");
    expect(await save(user)).toBe("Call **mom**");
  });

  it("Cmd+Z in the journal box takes back the last word typed", async () => {
    const { user, box } = await openAddBox("Journal", "Call mom ");
    typeInto(box, "Call mom and dad");
    await user.keyboard("{Meta>}z{/Meta}");
    expect(box).toHaveTextContent("Call mom");
    expect(box).not.toHaveTextContent("and dad");
  });

  it("Ctrl+B bolds the word at the caret", async () => {
    const { user } = await openAddBox("To-do", "Call mom");
    await user.keyboard("{Control>}b{/Control}");
    expect(await save(user)).toBe("Call **mom**");
  });

  it("typing @ then picking keeps the bold around it", async () => {
    const { user, box } = await openAddBox("To-do", "Call");
    await user.click(screen.getByRole("button", { name: "Bold" }));
    typeInto(box, "Call @Al");
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(screen.getByText("@Alex").className).toMatch(/liveBold.*liveMention/);
  });
});
