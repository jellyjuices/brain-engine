import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NoteOptionsSheet } from "@/components/note-options-sheet/note-options-sheet.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const shed = note("projects/garden-shed.md", "Cedar lasts longer than pine. #wood\n", {
  title: "Garden shed",
  type: "Project",
  tags: ["garden"],
});
const sam = note("people/sam-lee.md", "Sam.", { title: "Sam Lee", type: "Person" });

beforeAll(unlockTestVault);

afterEach(async () => {
  cleanup();
  await clearStore();
});

function buttonNames() {
  return screen.getAllByRole("button").map((b) => b.textContent);
}

describe("the note options sheet", () => {
  it("lists Edit, Add note, Manage tags in order, with no Delete on a project", () => {
    render(<NoteOptionsSheet note={shed} finish={vi.fn()} />);
    expect(buttonNames()).toEqual(["Edit", "Add note", "Manage tags"]);
  });

  it("ends with Delete on a person", () => {
    render(<NoteOptionsSheet note={sam} finish={vi.fn()} />);
    expect(buttonNames()).toEqual(["Edit", "Add note", "Manage tags", "Delete"]);
  });

  it("Delete finishes with a delete answer", async () => {
    const finish = vi.fn();
    render(<NoteOptionsSheet note={sam} finish={finish} />);
    await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: "Delete" }));
    expect(finish).toHaveBeenCalledWith({ kind: "delete" });
  });

  it("Manage tags ticks the note's own tags and Back returns to the menu", async () => {
    await putNotes([shed]);
    render(<NoteOptionsSheet note={shed} finish={vi.fn()} />);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Manage tags" }));
    expect(await screen.findByRole("button", { name: /garden/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /wood/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByRole("button", { name: "Add note" })).toBeVisible();
  });

  it("Save finishes with the picked tags", async () => {
    await putNotes([shed]);
    const finish = vi.fn();
    render(<NoteOptionsSheet note={shed} finish={finish} />);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Manage tags" }));
    await user.click(await screen.findByRole("button", { name: /wood/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(finish).toHaveBeenCalledWith({ kind: "tags", picked: ["garden"] });
  });
});
