import { screen } from "@testing-library/react";
import { vi } from "vitest";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { copy } from "@/content/index.ts";

export const RUN = { path: "goals/run-far.md", title: "Run far" };
export const SLEEP = { path: "goals/sleep-well.md", title: "Sleep well" };
export const READ = { path: "goals/read-more.md", title: "Read more" };
export const GOALS = [RUN, SLEEP, READ];

export function listOf(items: typeof GOALS, onReorder = vi.fn()) {
  return (
    <ReorderList items={items} keyOf={(g) => g.path} labelOf={(g) => g.title} onReorder={onReorder}>
      {(g) => <p>{g.title}</p>}
    </ReorderList>
  );
}

export function shown() {
  return screen.getAllByRole("paragraph").map((p) => p.textContent);
}

export function handleOf(goal: typeof RUN) {
  return screen.getByRole("button", { name: copy.common.move(goal.title) });
}
