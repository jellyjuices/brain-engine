import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NoteOptionsMenu } from "@/components/note-options-sheet/note-options-menu.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";

const note: StoredNote = {
  path: "things/rec-centre.md",
  type: "Thing",
  title: "Rec centre",
  description: "",
  tags: [],
  status: "active",
  modified: "2026-11-05",
  meta: {},
  body: "",
  hash: "h1",
};

it("Move row after Add note calls onMove", async () => {
  const onMove = vi.fn();
  render(<NoteOptionsMenu note={note} finish={vi.fn()} showTags={vi.fn()} onMove={onMove} />);
  const rows = screen.getAllByRole("button").map((row) => row.textContent);
  expect(rows).toEqual(["Edit", "Add note", "Move", "Manage tags", "Delete"]);
  await userEvent.click(screen.getByRole("button", { name: "Move" }));
  expect(onMove).toHaveBeenCalledOnce();
});
