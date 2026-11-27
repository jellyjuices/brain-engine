import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { typeInto } from "../../live-box.ts";
import { openNote, sentBody, setupEdit } from "./edit-helpers.tsx";

setupEdit();

describe("note edit mentions and tags", () => {
  it("a typed @ lists people and the pick shows as a name", async () => {
    const user = userEvent.setup();
    const { view, box } = await openNote();
    typeInto(box, "Call @Al");
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(box).toHaveTextContent("Call @Alex");
    await sentBody(view);
  });

  it("a picked name is saved as a link to its note", async () => {
    const user = userEvent.setup();
    const { view, box } = await openNote();
    typeInto(box, "Call @Al");
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(await sentBody(view)).toBe("Call [Alex](../people/alex.md) ");
  });

  it("a link already in the note shows as a name and saves as a link", async () => {
    const { view, box } = await openNote("Call [Alex](../people/alex.md) today");
    expect(box).toHaveTextContent("Call @Alex today");
    typeInto(box, "Call @Alex tonight");
    expect(await sentBody(view)).toBe("Call [Alex](../people/alex.md) tonight");
  });

  it("a typed # lists tags and the pick joins the note's tags as a chip", async () => {
    const user = userEvent.setup();
    const { view, box } = await openNote();
    typeInto(box, "Sample #mon");
    await user.click(await screen.findByRole("button", { name: /#money/ }));
    expect(box).toHaveTextContent("Sample");
    expect(screen.getByRole("button", { name: "Remove #money" })).toBeInTheDocument();
    await sentBody(view);
  });

  it("Escape hides the list and stays on the page", async () => {
    const user = userEvent.setup();
    const { view, box } = await openNote();
    typeInto(box, "Call @Al");
    await screen.findByRole("button", { name: /Alex/ });
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: /Alex/ })).toBeNull();
    expect(box).toBeInTheDocument();
    await sentBody(view);
  });

  it("the Mention tool opens the list with every kind of note", async () => {
    const user = userEvent.setup();
    const { view } = await openNote();
    await user.click(screen.getByRole("button", { name: "Mention" }));
    expect(await screen.findByRole("button", { name: /Alex/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Save for a trip/ }));
    expect(await sentBody(view)).toBe("[Save for a trip](../goals/save.md) ");
  });

  it("the Tag tool puts a # in the text and opens the tag list", async () => {
    const user = userEvent.setup();
    const { view, box } = await openNote("Pay rent");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    expect(box).toHaveTextContent("Pay rent #");
    expect(await screen.findByRole("button", { name: /#money/ })).toBeInTheDocument();
    await sentBody(view);
  });
});
