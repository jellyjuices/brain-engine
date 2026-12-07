import { test } from "node:test";
import assert from "node:assert/strict";
import { byDue, inTodoView, todoOrder } from "../shared/todos/index.ts";

const NOW = "2026-12-07";

type Item = { text: string; due?: string; priority?: "high" | "low" };

const order = (view: Parameters<typeof todoOrder>[0], items: Item[]) =>
  [...items].sort(todoOrder(view, NOW)).map((i) => i.text);

test("Today puts overdue first, then priority, then date, then words", () => {
  const items: Item[] = [
    { text: "d low today", due: NOW, priority: "low" },
    { text: "c normal today", due: NOW },
    { text: "b high today", due: NOW, priority: "high" },
    { text: "a low late", due: "2026-12-01", priority: "low" },
    { text: "a2 high late", due: "2026-12-03", priority: "high" },
    { text: "a3 high late earlier", due: "2026-12-02", priority: "high" },
  ];
  assert.deepEqual(order("today", items), [
    "a3 high late earlier",
    "a2 high late",
    "a low late",
    "b high today",
    "c normal today",
    "d low today",
  ]);
});

test("Soon sorts by date, then priority", () => {
  const items: Item[] = [
    { text: "later high", due: "2026-12-12", priority: "high" },
    { text: "early low", due: "2026-12-09", priority: "low" },
    { text: "early high", due: "2026-12-09", priority: "high" },
    { text: "early normal", due: "2026-12-09" },
  ];
  assert.deepEqual(order("soon", items), ["early high", "early normal", "early low", "later high"]);
});

test("Every other view sorts by priority, then date, then words", () => {
  const items: Item[] = [
    { text: "low early", due: "2026-12-01", priority: "low" },
    { text: "normal none" },
    { text: "high none", priority: "high" },
    { text: "normal early", due: "2026-12-01" },
    { text: "a normal none" },
    { text: "high late", due: "2026-12-30", priority: "high" },
  ];
  assert.deepEqual(order("all", items), [
    "high late",
    "high none",
    "normal early",
    "a normal none",
    "normal none",
    "low early",
  ]);
  assert.deepEqual(order("no-date", items), order("all", items));
});

test("a to-do with no priority token sorts as normal", () => {
  const items: Item[] = [
    { text: "low", priority: "low" },
    { text: "plain" },
    { text: "high", priority: "high" },
  ];
  assert.deepEqual(order("all", items), ["high", "plain", "low"]);
});

test("byDue still sorts by date, then words, and ignores priority", () => {
  const items: Item[] = [
    { text: "b high", due: "2026-12-02", priority: "high" },
    { text: "a low", due: "2026-12-02", priority: "low" },
    { text: "no date" },
    { text: "early", due: "2026-12-01" },
  ];
  assert.deepEqual([...items].sort(byDue).map((i) => i.text), ["early", "a low", "b high", "no date"]);
});

test("a High to-do with no date is not on Today", () => {
  assert.equal(inTodoView("today", { text: "x", priority: "high" } as never, NOW), false);
});
