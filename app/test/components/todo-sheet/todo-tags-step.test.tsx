import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TodoSheet } from "@/components/todo-sheet/todo-sheet.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { note, unlockTestVault } from "../../helpers.ts";

afterEach(cleanup);

const line = "- [ ] Buy tomato stakes #garden #spring";
const garden = note("projects/garden.md", `# Garden\n\n${line}\n`, {
  title: "Garden",
  type: "Place",
});
const todo = makeTodo({
  text: "Buy tomato stakes #garden #spring",
  path: garden.path,
  subject: "Garden",
});

beforeAll(unlockTestVault);

afterEach(async () => {
  await clearStore();
});

describe("the tags step", () => {
  it("shows the line's own tags ticked", async () => {
    await putNotes([garden]);
    render(<TodoSheet todo={todo} start="tags" now="2026-11-17" finish={vi.fn()} />);
    await screen.findByRole("button", { name: /garden/ });
    expect(screen.getByRole("button", { name: /garden/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /spring/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("Back goes to the menu", async () => {
    await putNotes([garden]);
    const finish = vi.fn();
    render(<TodoSheet todo={todo} start="tags" now="2026-11-17" finish={finish} />);
    await screen.findByRole("button", { name: /garden/ });
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByText("Move");
  });

  it("Save sends the picked tags", async () => {
    await putNotes([garden]);
    const finish = vi.fn();
    render(<TodoSheet todo={todo} start="tags" now="2026-11-17" finish={finish} />);
    await screen.findByRole("button", { name: /garden/ });
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: /spring/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(finish).toHaveBeenCalledWith({ kind: "tags", picked: ["garden"] });
  });

  it("Save after untick all sends no tags", async () => {
    await putNotes([garden]);
    const finish = vi.fn();
    render(<TodoSheet todo={todo} start="tags" now="2026-11-17" finish={finish} />);
    await screen.findByRole("button", { name: /garden/ });
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: /garden/ }));
    await user.click(screen.getByRole("button", { name: /spring/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(finish).toHaveBeenCalledWith({ kind: "tags", picked: [] });
  });
});
