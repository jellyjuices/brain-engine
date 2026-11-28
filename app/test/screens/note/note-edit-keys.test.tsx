import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { go } from "@/lib/platform/router.ts";
import { typeInto, typeMore } from "../../live-box.ts";
import { openNote, sentBody, setupEdit } from "./edit-helpers.tsx";

vi.mock("@/lib/platform/router.ts", async (original) => ({
  ...(await original<object>()),
  go: vi.fn(),
  back: vi.fn(),
}));

setupEdit();
beforeEach(() => {
  vi.mocked(go).mockClear();
});

describe("note edit keys", () => {
  it("Cmd+Enter goes back to the page and the edit is sent", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Plan");
    typeMore(box, " more");
    await user.keyboard("{Meta>}{Enter}{/Meta}");
    expect(go).toHaveBeenCalledWith("/note/areas/fitness.md");
    expect(await sentBody(view)).toBe("Plan more");
  });

  it("Ctrl+Enter does the same off a Mac", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Plan");
    typeMore(box, " more");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(go).toHaveBeenCalledTimes(1);
    await sentBody(view);
  });

  it("Enter alone adds a line and stays on the page", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Plan");
    box.focus();
    await user.keyboard("{Enter}");
    expect(go).not.toHaveBeenCalled();
    view.unmount();
  });

  it("a second Escape goes back to the page, the first only closes the list", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote();
    typeInto(box, "Call @Al");
    await screen.findByRole("button", { name: /Alex/ });
    await user.keyboard("{Escape}");
    expect(go).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(go).toHaveBeenCalledTimes(1);
    await sentBody(view);
  });

  it("Cmd+Z takes back the last word typed and Cmd+Shift+Z puts it back", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Plan");
    typeMore(box, " first");
    typeMore(box, " second");
    await user.keyboard("{Meta>}z{/Meta}");
    expect(box).toHaveTextContent("Plan first");
    await user.keyboard("{Meta>}{Shift>}z{/Shift}{/Meta}");
    expect(box).toHaveTextContent("Plan first second");
    await sentBody(view);
  });

  it("Cmd+Z takes back a Bold tap", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Call mom now");
    selectEditable(box, 5, 8);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    box.focus();
    await user.keyboard("{Meta>}z{/Meta}");
    expect(screen.queryByText("mom")).toBeNull();
    view.unmount();
  });

  it("Escape with the Date sheet open only closes the sheet", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Plan");
    typeMore(box, " more");
    await user.click(screen.getByRole("button", { name: "Date" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(go).not.toHaveBeenCalled();
    expect(box).toHaveTextContent("Plan more");
    expect(await sentBody(view)).toBe("Plan more");
  });

  it("a name picked with the Mention tool is saved as a link when you go back", async () => {
    const user = userEvent.setup({ delay: null });
    const { view } = await openNote("Call ");
    await user.click(screen.getByRole("button", { name: "Mention" }));
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(go).toHaveBeenCalledTimes(1);
    expect(await sentBody(view)).toBe("Call [Alex](../people/alex.md) ");
  });
});
