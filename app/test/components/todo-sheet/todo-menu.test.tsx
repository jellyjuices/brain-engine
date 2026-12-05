import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TodoSheet } from "@/components/todo-sheet/todo-sheet.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { note, unlockTestVault } from "../../helpers.ts";

afterEach(cleanup);

const garden = note("projects/garden.md", "", {
  title: "Garden",
  type: "Place",
});
const stakes = makeTodo({ text: "Buy tomato stakes", path: "places/garden.md", subject: "Garden" });
const market = makeTodo({
  text: "Farmers market",
  path: "places/garden.md",
  subject: "Garden",
  kind: "event",
  due: "2026-11-17",
});

beforeAll(unlockTestVault);

afterEach(async () => {
  await clearStore();
});

describe("the todo menu", () => {
  it("a to-do shows Manage tags right before Move", () => {
    render(<TodoSheet todo={stakes} start="menu" now="2026-11-17" finish={vi.fn()} />);
    const titles = screen.getAllByRole("button").map((b) => b.textContent);
    expect(titles).toContain("Manage tags");
    expect(titles.indexOf("Move")).toBe(titles.indexOf("Manage tags") + 1);
  });

  it("an event has no Manage tags", () => {
    render(<TodoSheet todo={market} start="menu" now="2026-11-17" finish={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Manage tags" })).toBeNull();
  });

  it("Manage tags opens the tags step", async () => {
    await putNotes([garden]);
    render(<TodoSheet todo={stakes} start="menu" now="2026-11-17" finish={vi.fn()} />);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Manage tags" }));
    await screen.findByPlaceholderText("Find or add a tag");
  });
});
