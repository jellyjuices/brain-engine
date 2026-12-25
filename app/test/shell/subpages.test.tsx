import "fake-indexeddb/auto";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { copy } from "@/content/index.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { fixture, unlockTestVault } from "../helpers.ts";
import { renderShell, resetShell, stubUnsorted } from "./shell-setup.tsx";

beforeAll(unlockTestVault);

beforeEach(async () => {
  stubUnsorted(0);
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => {
  cleanup();
  resetShell();
});

describe("a subpage on a small screen", () => {
  it("shows no Add button, and an add request still opens the to-do box with Save", async () => {
    renderShell("phone", "/settings");
    expect(screen.queryByRole("button", { name: copy.nav.add })).toBeNull();
    act(() => requestAdd({ into: "people/alex.md" }));
    expect(await screen.findByRole("textbox", { name: copy.add.todo })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.common.save })).toBeVisible();
  });

  it("the plus on a person opens the kinds, and Note is for that person with no question", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone", "/note/people/alex.md", <ScreenHost />);
    await user.click(await screen.findByRole("button", { name: copy.notes.addTo("Alex") }));
    await user.click(await screen.findByRole("menuitem", { name: copy.common.note }));
    expect(await screen.findByRole("textbox", { name: copy.common.note })).toHaveAttribute(
      "data-placeholder",
      copy.add.noteAbout("Alex"),
    );
  });

  it("Back in Settings goes to To-dos", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone", "/settings", <ScreenHost />);
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    expect(await screen.findByRole("heading", { name: copy.todos.title })).toBeVisible();
  });
});
