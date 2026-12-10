import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickNote } from "@/components/picker-sheet/picker-sheet.tsx";
import {
  pickSortSubject,
  type SubjectPick,
} from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { note } from "../../helpers.ts";
import { copy } from "@/content/index.ts";

const notes = vi.hoisted(() => ({ all: vi.fn() }));
vi.mock("@/lib/storage/store.ts", () => ({ allNotes: notes.all }));

const chantal = note("people/chantal.md", "", { title: "Chantal", type: "Person" });
const cycling = note("topics/cycling.md", "", { title: "Cycling", type: "Topic" });

beforeEach(() => {
  notes.all.mockResolvedValue([chantal, cycling]);
});

afterEach(() => {
  document.body.replaceChildren();
});

async function openPicker(): Promise<{ answer: Promise<SubjectPick | null> }> {
  let answer: Promise<SubjectPick | null> = Promise.resolve(null);
  await act(async () => {
    answer = pickSortSubject(copy.sort.pickSubject);
  });
  await screen.findByRole("button", { name: /Chantal/ });
  return { answer };
}

describe("subject picker", () => {
  it("shows Add new as the last row of the list", async () => {
    await openPicker();

    const rows = screen.getAllByRole("button").map((b) => b.textContent);
    expect(rows.at(-1)).toBe(copy.sort.addNew(""));
  });

  it("names what the owner typed in the Add new row", async () => {
    const user = userEvent.setup({ delay: null });
    await openPicker();

    await user.type(screen.getByRole("searchbox"), "Sam Lee");

    expect(screen.getByRole("button", { name: copy.sort.addNew("Sam Lee") })).toBeTruthy();
  });

  it("Add new opens the name step in the same sheet, filled from the search text", async () => {
    const user = userEvent.setup({ delay: null });
    await openPicker();
    await user.type(screen.getByRole("searchbox"), "Sam Lee");

    await user.click(screen.getByRole("button", { name: copy.sort.addNew("Sam Lee") }));

    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect((screen.getByLabelText(copy.sort.newName) as HTMLInputElement).value).toBe("Sam Lee");
    expect(screen.getByRole("button", { name: copy.sort.addAndSort("Sam Lee") })).toBeTruthy();
  });

  it("the name step puts the cursor in the name and labels the kinds", async () => {
    const user = userEvent.setup({ delay: null });
    await openPicker();

    await user.click(screen.getByRole("button", { name: copy.sort.addNew("") }));

    expect(document.activeElement).toBe(screen.getByLabelText(copy.sort.newName));
    expect(screen.getByRole("heading", { name: copy.sort.newKind })).toBeTruthy();
  });

  it("Back from the name step returns to the list", async () => {
    const user = userEvent.setup({ delay: null });
    await openPicker();
    await user.click(screen.getByRole("button", { name: copy.sort.addNew("") }));

    await user.click(screen.getByRole("button", { name: copy.common.back }));

    expect(screen.getByRole("button", { name: /Chantal/ })).toBeTruthy();
  });

  it("saves the chosen kind and the typed name", async () => {
    const user = userEvent.setup({ delay: null });
    const { answer } = await openPicker();
    await user.type(screen.getByRole("searchbox"), "Sam Lee");
    await user.click(screen.getByRole("button", { name: copy.sort.addNew("Sam Lee") }));
    await user.click(screen.getByRole("button", { name: /Place/ }));

    await user.click(screen.getByRole("button", { name: copy.sort.addAndSort("Sam Lee") }));

    expect(await answer).toEqual({ type: "Place", name: "Sam Lee" });
  });

  it("an empty name cannot be saved", async () => {
    const user = userEvent.setup({ delay: null });
    await openPicker();
    await user.click(screen.getByRole("button", { name: copy.sort.addNew("") }));

    const save = screen.getByRole("button", { name: copy.sort.addAndSort("") });

    expect((save as HTMLButtonElement).disabled).toBe(true);
    await user.type(screen.getByLabelText(copy.sort.newName), "   ");
    expect((save as HTMLButtonElement).disabled).toBe(true);
  });

  it("picking an existing subject answers with that note", async () => {
    const user = userEvent.setup({ delay: null });
    const { answer } = await openPicker();

    await user.click(screen.getByRole("button", { name: /Cycling/ }));

    expect(await answer).toEqual({ note: cycling });
  });
});

describe("note picker", () => {
  it("has no Add new row", async () => {
    await act(async () => {
      void pickNote(copy.sort.pickSubject);
    });
    await screen.findByRole("button", { name: /Chantal/ });

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: copy.sort.addNew("") })).toBeNull(),
    );
  });
});

describe("subject picker with made subjects", () => {
  it("lists a subject made earlier and picks it", async () => {
    let answer: Promise<SubjectPick | null> = Promise.resolve(null);
    await act(async () => {
      answer = pickSortSubject(copy.sort.pickSubject, [{ type: "Topic", name: "Fanfiction" }]);
    });
    const user = userEvent.setup({ delay: null });
    await user.click(await screen.findByRole("button", { name: /Fanfiction/ }));
    expect(await answer).toEqual({ type: "Topic", name: "Fanfiction" });
  });
});
