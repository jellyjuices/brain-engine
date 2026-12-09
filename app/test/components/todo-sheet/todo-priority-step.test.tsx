import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TodoSheet } from "@/components/todo-sheet/todo-sheet.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { unlockTestVault } from "../../helpers.ts";

const NOW = "2026-11-17";
const stakes = makeTodo({ text: "Buy tomato stakes", path: "places/garden.md", subject: "Garden" });
const urgent = makeTodo({
  text: "Book the roofer",
  path: "places/garden.md",
  subject: "Garden",
  priority: "high",
});
const market = makeTodo({
  text: "Farmers market",
  path: "places/garden.md",
  subject: "Garden",
  kind: "event",
  due: NOW,
});

beforeAll(unlockTestVault);

afterEach(async () => {
  cleanup();
  await clearStore();
});

function open(todo: typeof stakes, finish = vi.fn()) {
  render(<TodoSheet todo={todo} start="menu" now={NOW} finish={finish} />);
  return { finish, user: userEvent.setup({ delay: null }) };
}

describe("the Priority row", () => {
  it("a to-do with no mark shows Normal on the row", () => {
    open(stakes);
    expect(screen.getByRole("button", { name: /^Priority\s*Normal$/ })).toBeTruthy();
  });

  it("a high to-do shows High on the row", () => {
    open(urgent);
    expect(screen.getByRole("button", { name: /^Priority\s*High$/ })).toBeTruthy();
  });

  it("an event has no Priority row", () => {
    open(market);
    expect(screen.queryByRole("button", { name: /^Priority/ })).toBeNull();
  });
});

describe("the Priority step", () => {
  it("lists High, Normal and Low, and ticks the current one", async () => {
    const { user } = open(urgent);
    await user.click(screen.getByRole("button", { name: /^Priority/ }));
    const rows = screen
      .getAllByRole("button")
      .filter((b) => /^(High|Normal|Low)$/.test(b.textContent));
    expect(rows.map((b) => [b.textContent, b.querySelector("svg") !== null])).toEqual([
      ["High", true],
      ["Normal", false],
      ["Low", false],
    ]);
  });

  it("the back arrow returns to the menu", async () => {
    const { user, finish } = open(stakes);
    await user.click(screen.getByRole("button", { name: /^Priority/ }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: /^Priority/ })).toBeTruthy();
    expect(finish).not.toHaveBeenCalled();
  });

  it.each([
    ["High", "high"],
    ["Normal", "normal"],
    ["Low", "low"],
  ])("tapping %s closes the sheet with that level", async (name, level) => {
    const { user, finish } = open(stakes);
    await user.click(screen.getByRole("button", { name: /^Priority/ }));
    await user.click(screen.getByRole("button", { name }));
    expect(finish.mock.calls).toEqual([[{ kind: "priority", level }]]);
  });
});
