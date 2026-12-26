import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { openNote, sentBody, setupEdit } from "./edit-helpers.tsx";

setupEdit();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-21T10:00:00"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("note edit tools", () => {
  it("Italic on a selected word draws it and saves the marks", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Call mom now");
    selectEditable(box, 5, 8);
    await user.click(screen.getByRole("button", { name: "Italic" }));
    expect(screen.getByText("mom").className).toMatch(/liveItalic/);
    expect(await sentBody(view)).toBe("Call _mom_ now");
  });

  it("List puts a dash on the line and draws a bullet", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Milk\nEggs");
    selectEditable(box, 7, 7);
    await user.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByText("-").className).toMatch(/liveBullet/);
    expect(await sentBody(view)).toBe("Milk\n- Eggs");
  });

  it("Bold shows pressed while the caret is in a bold word", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Call **mom** now");
    selectEditable(box, 6, 6);
    fireEvent.keyUp(box);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Italic" })).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "To-do" }));
    await sentBody(view);
  });

  it("Cmd+B bolds the selected word", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Call mom now");
    selectEditable(box, 5, 8);
    box.focus();
    await user.keyboard("{Meta>}b{/Meta}");
    expect(screen.getByText("mom").className).toMatch(/liveBold/);
    expect(await sentBody(view)).toBe("Call **mom** now");
  });

  it("a tool tap keeps the keyboard up", async () => {
    const { view } = await openNote("Call mom");
    const stayed = fireEvent.pointerDown(screen.getByRole("button", { name: "Bold" }));
    expect(stayed).toBe(false);
    view.unmount();
  });

  it("the To-do tool starts a to-do line of its own", async () => {
    const user = userEvent.setup({ delay: null });
    const { view } = await openNote("Plan");
    await user.click(screen.getByRole("button", { name: "To-do" }));
    expect(await sentBody(view)).toBe("Plan\n- [ ] ");
  });

  it("the Date tool writes the day at the caret that was kept while the sheet was open", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Call mom now");
    selectEditable(box, 4, 4);
    await user.click(screen.getByRole("button", { name: "Date" }));
    const day = await screen.findByRole("button", { name: /Sunday, November 22, 2026/ });
    selectEditable(box, 12, 12);
    await user.click(day);
    expect(await sentBody(view)).toBe("Call2026-11-22 mom now");
  });
});
