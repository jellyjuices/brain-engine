import "fake-indexeddb/auto";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { copy } from "@/content/index.ts";
import { go } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { fixture, unlockTestVault } from "../helpers.ts";
import { typeInto } from "../live-box.ts";
import { finishClosing, renderShell, resetShell, stubUnsorted } from "./shell-setup.tsx";

function mainNav() {
  return screen.queryByRole("navigation", { name: copy.nav.main });
}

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

  it("closing the panel gives the focus back to the plus that opened it", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone", "/note/people/alex.md", <ScreenHost />);
    const plus = await screen.findByRole("button", { name: copy.notes.addTo("Alex") });
    await user.click(plus);
    await screen.findByRole("menu", { name: copy.add.newTitle });
    await user.keyboard("{Escape}");
    finishClosing();
    expect(plus).toHaveFocus();
  });

  it("an open box keeps its words when the page changes, and closing it stays on that page", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone");
    await user.click(screen.getByRole("button", { name: copy.nav.add }));
    await user.click(screen.getByRole("menuitem", { name: copy.add.todo }));
    const box = screen.getByRole("textbox", { name: copy.add.todo });
    typeInto(box, "Call the vet");

    act(() => go("/care"));
    await waitFor(() => expect(mainNav()).toBeNull());
    expect(screen.getByRole("textbox", { name: copy.add.todo })).toBe(box);
    expect([box.textContent, location.pathname]).toEqual(["Call the vet", "/care"]);

    const popped = new Promise((resolve) => addEventListener("popstate", resolve, { once: true }));
    await user.keyboard("{Escape}");
    await act(() => popped);
    finishClosing();
    expect([screen.queryByRole("textbox"), location.pathname]).toEqual([null, "/care"]);
  });

  it("Back in Settings goes to To-dos", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone", "/settings", <ScreenHost />);
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    expect(await screen.findByRole("heading", { name: copy.todos.title })).toBeVisible();
  });
});
