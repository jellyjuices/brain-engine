import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoView } from "@shared/todos/index.ts";
import { fromTodosResponse, localView } from "@/lib/notes/todo-views.ts";
import { TodosList } from "@/screens/todos/todos-list.tsx";
import { fixture, NOW } from "../../helpers.ts";

const WORDS = "Decide: Pick a plan";
const PATH = "decisions/pick-a-plan.md";
const LATER = "2026-11-09";

const row = {
  kind: "decision",
  text: WORDS,
  path: PATH,
  ref: `${PATH}::${WORDS}`,
};

function inView(view: TodoView, due: string) {
  const reply = { date: NOW, items: [{ ...row, due, noteTitle: "Pick a plan", done: false }] };
  const items = fromTodosResponse(reply)!.items;
  return <TodosList view={view} items={items} now={NOW} empty="" />;
}

function eventToday() {
  const items = localView(fixture(), "today", NOW).filter((t) => t.kind === "event");
  return <TodosList view="today" items={items} now={NOW} empty="" />;
}

const PLACES = [
  {
    what: "a decision in the Today view",
    list: () => inView("today", NOW),
    name: WORDS,
    path: PATH,
  },
  {
    what: "a decision in the Soon view",
    list: () => inView("soon", LATER),
    name: WORDS,
    path: PATH,
  },
  { what: "a decision in the All view", list: () => inView("all", LATER), name: WORDS, path: PATH },
  {
    what: "an event in the Today view",
    list: eventToday,
    name: "A sample event",
    path: "events/checkup.md",
  },
];

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

describe("a row that is not a to-do", () => {
  it.each(PLACES)(
    "$what has no to-do actions and a tap opens its page",
    async ({ list, name, path }) => {
      const user = userEvent.setup({ delay: null });
      render(list());
      const row = screen.getByRole("button", { name });
      expect(screen.queryByRole("checkbox")).toBeNull();
      expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([
        name,
      ]);
      fireEvent.contextMenu(row);
      expect(screen.queryByRole("dialog")).toBeNull();
      await user.click(row);
      expect(location.pathname).toBe(`/note/${path}`);
    },
  );
});

describe("a list with an open row", () => {
  it.each([
    ["decision", "decision"],
    ["to-do", undefined],
  ])("marks the open %s and gives a tap to its page", async (_name, kind) => {
    const open = { ...row, kind, due: NOW, noteTitle: "Pick a plan", done: false };
    const items = fromTodosResponse({ date: NOW, items: [open] })!.items;
    const onOpen = vi.fn();
    render(
      <TodosList view="today" items={items} now={NOW} empty="" openRef={row.ref} onOpen={onOpen} />,
    );
    const button = screen.getByRole("button", { current: "page" });
    await userEvent.setup({ delay: null }).click(button);
    expect([onOpen.mock.calls, location.pathname]).toEqual([[[items[0]]], "/"]);
  });
});
