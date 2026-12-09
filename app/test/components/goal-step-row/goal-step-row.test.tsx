import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GoalStepRow } from "@/components/goal-step-row/goal-step-row.tsx";
import type { GoalStep } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";

afterEach(cleanup);

const open: GoalStep = {
  text: "Book a sleep study",
  done: false,
  path: "goals/sleep-well.md",
  goal: "goals/sleep-well.md",
  ref: "goals/sleep-well.md#book-a-sleep-study",
};

const finished: GoalStep = { ...open, done: true, doneAt: "2026-11-02" };

describe("GoalStepRow", () => {
  it("an open step has the same swipe actions as every to-do row", () => {
    render(<GoalStepRow step={open} goal="Sleep well" subject="Sleep well" />);
    expect(
      [copy.todo.swipeDoNow, copy.todo.archive].map(
        (name) => screen.getByRole("button", { name: new RegExp(name) }).textContent,
      ),
    ).toEqual([copy.todo.swipeDoNow, copy.todo.archive]);
  });

  it("a done step has no swipe actions", () => {
    render(<GoalStepRow step={finished} goal="Sleep well" subject="Sleep well" />);
    expect(screen.queryByRole("button", { name: new RegExp(copy.todo.archive) })).toBeNull();
  });
});
