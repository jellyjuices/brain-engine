import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { go } from "@/lib/platform/router.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { note } from "../../helpers.ts";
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
  it("Enter stays on the page, and Cmd+Enter or Ctrl+Enter goes back with the edit sent", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Plan");
    typeMore(box, " more");
    await user.keyboard("{Enter}");
    expect(go).not.toHaveBeenCalled();
    await user.keyboard("{Meta>}{Enter}{/Meta}");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(vi.mocked(go).mock.calls).toEqual([
      ["/note/areas/fitness.md"],
      ["/note/areas/fitness.md"],
    ]);
    expect(await sentBody(view)).toBe("Plan more");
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

describe("note edit mentions and tags", () => {
  it("a typed @ lists people, and the pick shows as a name and saves as a link", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote();
    typeInto(box, "Call @Al");
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(box).toHaveTextContent("Call @Alex");
    expect(await sentBody(view)).toBe("Call [Alex](../people/alex.md) ");
  });

  it("a link already in the note shows as a name and saves as a link", async () => {
    const { view, box } = await openNote("Call [Alex](../people/alex.md) today");
    expect(box).toHaveTextContent("Call @Alex today");
    typeInto(box, "Call @Alex tonight");
    expect(await sentBody(view)).toBe("Call [Alex](../people/alex.md) tonight");
  });

  it("a link to a note whose title has stars shows every letter and saves the same link", async () => {
    await putNotes([note("areas/q1.md", "", { title: "Q1 *plan*", type: "Area" })]);
    const { view, box } = await openNote("Read [Q1 *plan*](q1.md) soon");
    expect(box).toHaveTextContent("Read @Q1 *plan* soon");
    typeMore(box, " now");
    expect(await sentBody(view)).toBe("Read [Q1 *plan*](q1.md) soon now");
  });

  it("a typed # lists tags and the pick goes in the text at the cursor", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote();
    typeInto(box, "Pay #mon on Friday", "Pay #mon".length);
    await user.click(await screen.findByRole("button", { name: /#money/ }));
    expect(screen.queryByRole("button", { name: "Remove #money" })).toBeNull();
    expect(await sentBody(view)).toBe("Pay #money on Friday");
  });

  it("the tag list also holds a tag that is only in the text of a note", async () => {
    await putNotes([note("areas/garden.md", "Plant in May. #seedlings", { title: "Garden" })]);
    const { view, box } = await openNote();
    typeInto(box, "Water the #seed");
    const listed = await screen.findByRole("button", { name: /#seed/ });
    expect(listed).toHaveTextContent("#seedlings");
    await sentBody(view);
  });

  it("the Mention tool opens the list with every kind of note", async () => {
    const user = userEvent.setup({ delay: null });
    const { view } = await openNote();
    await user.click(screen.getByRole("button", { name: "Mention" }));
    expect(await screen.findByRole("button", { name: /Alex/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Save for a trip/ }));
    expect(await sentBody(view)).toBe("[Save for a trip](../goals/save.md) ");
  });

  it("the Tag tool puts a # in the text and opens the tag list", async () => {
    const user = userEvent.setup({ delay: null });
    const { view, box } = await openNote("Pay rent");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    expect(box).toHaveTextContent("Pay rent #");
    expect(await screen.findByRole("button", { name: /#money/ })).toBeInTheDocument();
    await sentBody(view);
  });
});
