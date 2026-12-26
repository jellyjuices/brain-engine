import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoView } from "@shared/todos/index.ts";
import { computeToday, fromServer } from "@/lib/notes/today.ts";
import { fromTodosResponse } from "@/lib/notes/todo-views.ts";
import { TodayList } from "@/screens/today/today-list.tsx";
import { TodosList } from "@/screens/todos/todos-list.tsx";
import { NOW, note } from "../../helpers.ts";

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

function onToday() {
  const reply = {
    date: NOW,
    items: [{ ...row, due: NOW, group: "today", subject: "Pick a plan" }],
  };
  return <TodayList data={{ ...fromServer(reply)!, doneToday: 0 }} />;
}

function fromThisDevice() {
  const meta = { type: "Decision", status: "open", decide_by: NOW };
  const decision = note(PATH, "# Rants\n", { type: "Decision", title: "Pick a plan", meta });
  return <TodayList data={computeToday([decision], NOW)} />;
}

const PLACES = [
  { place: "the Today view", list: () => inView("today", NOW) },
  { place: "the Soon view", list: () => inView("soon", LATER) },
  { place: "the All view", list: () => inView("all", LATER) },
  { place: "the day list from the home server", list: onToday },
  { place: "the day list from this device", list: fromThisDevice },
];

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

describe("a decision with a date", () => {
  it.each(PLACES)("in $place has no to-do actions and a tap opens its page", async ({ list }) => {
    const user = userEvent.setup({ delay: null });
    render(list());
    const row = screen.getByRole("button", { name: WORDS });
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([WORDS]);
    fireEvent.contextMenu(row);
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(row);
    expect(location.pathname).toBe(`/note/${PATH}`);
  });
});

describe("a list with an open row", () => {
  it.each(["decision", "todo"])("marks the open %s and gives a tap to its page", async (kind) => {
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
