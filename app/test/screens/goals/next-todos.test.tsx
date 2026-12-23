import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { GoalSummary } from "@shared/todos/index.ts";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { go } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { endScreenTest, note, unlockTestVault } from "../../helpers.ts";
import { DONE, listedGoal, openGoals, serveGoals, SLEEP, SQUAT, tapUndo } from "./goals-setup.tsx";

const BELT = "Buy a lifting belt";

function withNext(goal: GoalSummary, text: string): GoalSummary {
  const ref = `${goal.path}::${text}`;
  return { ...goal, next: { text, done: false, path: goal.path, goal: goal.path, ref } };
}

const LIFT = withNext(SQUAT, BELT);
const SEVEN = [1, 2, 3, 4, 5, 6, 7].map((n) =>
  withNext(listedGoal(`room-${n}`, `Room ${n}`), `Paint room ${n}`),
);

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  clearToasts();
  registerWrites();
  go("/goals");
});

afterEach(endScreenTest);

function nextSection() {
  return screen.findByRole("region", { name: copy.goals.nextForEach });
}

async function shownTodos() {
  const boxes = within(await nextSection()).getAllByRole("checkbox");
  return boxes.map((box) => box.getAttribute("aria-label"));
}

async function openWithBelt() {
  await putNotes([
    note(SQUAT.path, `# To-dos\n\n- [ ] ${BELT}\n`, { type: "Goal", title: SQUAT.title }),
  ]);
  serveGoals({ goals: [LIFT] });
  const user = openGoals();
  await user.click(within(await nextSection()).getByRole("checkbox", { name: BELT }));
  return user;
}

describe("Next to-do for each goal", () => {
  it("shows the next to-do with the name of its goal", async () => {
    serveGoals({ goals: [LIFT, SLEEP] });
    openGoals();
    const section = await nextSection();
    expect([await shownTodos(), within(section).getByText(SQUAT.title).textContent]).toEqual([
      [BELT],
      SQUAT.title,
    ]);
  });

  it("is hidden when no active goal has a next to-do", async () => {
    serveGoals({ goals: [SQUAT], stopped: [withNext(DONE, "Book a race")] });
    openGoals();
    await screen.findByRole("region", { name: copy.goals.yourGoals });
    expect(screen.queryByRole("region", { name: copy.goals.nextForEach })).toBeNull();
  });

  it("shows the first 4, and a button that says how many more there are", async () => {
    serveGoals({ goals: SEVEN });
    openGoals();
    expect(await shownTodos()).toEqual([
      "Paint room 1",
      "Paint room 2",
      "Paint room 3",
      "Paint room 4",
    ]);
    expect(screen.getByRole("button", { name: "Show 3 more" })).toBeInTheDocument();
  });

  it("Show 3 more shows all of them, and the button goes away", async () => {
    serveGoals({ goals: SEVEN });
    const user = openGoals();
    await user.click(await screen.findByRole("button", { name: "Show 3 more" }));
    expect([await shownTodos(), screen.queryByRole("button", { name: "Show 3 more" })]).toEqual([
      SEVEN.map((goal) => goal.next?.text),
      null,
    ]);
  });

  it("a tick says it counts toward the goal and takes the row away at once", async () => {
    await openWithBelt();
    const words = copy.todos.doneOnGoal(SQUAT.title, SQUAT.title);
    expect(await screen.findByText(words)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("checkbox", { name: BELT })).toBeNull());
  });

  it("Undo brings a ticked to-do back", async () => {
    const user = await openWithBelt();
    await waitFor(() => expect(screen.queryByRole("checkbox", { name: BELT })).toBeNull());
    await tapUndo(user);
    expect(await screen.findByRole("checkbox", { name: BELT })).toBeInTheDocument();
  });
});
