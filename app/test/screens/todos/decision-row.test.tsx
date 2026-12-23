import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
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
  it.each(PLACES)("has no circle in $place", ({ list }) => {
    render(list());
    expect(screen.getByRole("button", { name: WORDS })).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it.each(PLACES)("has no to-do actions beside it in $place", ({ list }) => {
    render(list());
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([WORDS]);
  });

  it.each(PLACES)("opens no menu on a right-click in $place", ({ list }) => {
    render(list());
    fireEvent.contextMenu(screen.getByRole("button", { name: WORDS }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each(PLACES)("opens the page of the decision on a tap in $place", async ({ list }) => {
    const user = userEvent.setup({ delay: null });
    render(list());
    await user.click(screen.getByRole("button", { name: WORDS }));
    expect(location.pathname).toBe(`/note/${PATH}`);
  });
});
