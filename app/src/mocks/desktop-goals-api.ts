import {
  goalListsOf,
  goalStateOf,
  historyIn,
  leadOf,
  linkLabel,
  targetsIn,
  todoOrder,
  type GoalLink,
  type GoalLists,
  type GoalStep,
  type GoalView,
  type ReadLoop,
} from "@shared/todos/index.ts";
import { NOTES_HEADING, sectionRange } from "@shared/line/index.ts";
import { relationsIn } from "@shared/relations/index.ts";
import { areasOf } from "@/lib/notes/goals.ts";
import { str } from "@/lib/notes/facts.ts";
import { isArchived, todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { allLoops, todoRef } from "@/lib/notes/todos.ts";
import { withGoalEdits } from "@/lib/sync/goal-edits.ts";
import { withGoalListEdits } from "@/lib/sync/goal-list-edits.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";

function isToward(loop: ReadLoop, goal: StoredNote): boolean {
  if (loop.path === goal.path) return true;
  return (loop.toward ?? []).some((link) => linkLabel(link) === goal.title);
}

function stepOf(loop: ReadLoop, goal: string): GoalStep {
  const { text, done, doneAt, due, every, priority, path } = loop;
  return { text, done, doneAt, due, every, priority, path, goal, ref: todoRef(path, text) };
}

function linksUnder(notes: StoredNote[], goal: StoredNote, heading: string): GoalLink[] {
  return relationsIn(goal)
    .filter((relation) => relation.heading === heading)
    .flatMap(({ to, role }) => {
      const note = notes.find((one) => one.path === to);
      return note ? [{ path: to, title: note.title, type: note.type, ...(role && { role }) }] : [];
    });
}

function freeNotes(body: string): string {
  const lines = body.split("\n");
  const range = sectionRange(lines, NOTES_HEADING);
  return range
    ? lines
        .slice(...range)
        .join("\n")
        .trim()
    : "";
}

function savedGoal(notes: StoredNote[], goal: StoredNote): GoalView {
  const now = todayIso();
  const { path, title, description, meta, body, hash } = goal;
  const targets = targetsIn(body, path);
  const history = historyIn(body, targets);
  const toward = allLoops(notes)
    .filter((loop) => !loop.dropped && isToward(loop, goal))
    .map((loop) => stepOf(loop, path));
  const state = goalStateOf(meta.status, meta.back, now);
  const open = toward.filter((step) => !step.done).sort(todoOrder("all", now));
  return {
    path,
    title,
    description,
    hash,
    state,
    status: str(meta.status),
    why: str(meta.why),
    when: str(meta.when) || undefined,
    back: str(meta.back) || undefined,
    stopped: str(meta.stopped) || undefined,
    backToday: false,
    areas: areasOf(goal),
    decisions: [],
    lead: leadOf(targets),
    lastTick: history[0]?.date,
    next: state === "active" ? open[0] : undefined,
    targets,
    toward,
    history,
    ties: [],
    projects: linksUnder(notes, goal, "Projects"),
    people: linksUnder(notes, goal, "People"),
    groups: linksUnder(notes, goal, "Groups"),
    topics: linksUnder(notes, goal, "Topics"),
    related: [],
    notes: freeNotes(body),
  };
}

function goalViews(notes: StoredNote[], edits: OutboxItem[]): GoalView[] {
  return notes
    .filter((note) => note.type === "Goal" && !isArchived(note))
    .map((note) => withGoalEdits(savedGoal(notes, note), edits));
}

export function goalViewAt(
  notes: StoredNote[],
  edits: OutboxItem[],
  path: string,
): GoalView | undefined {
  return goalViews(notes, edits).find((goal) => goal.path === path);
}

export function goalListsFrom(notes: StoredNote[], edits: OutboxItem[]): GoalLists {
  const lists = goalListsOf(
    goalViews(notes, edits).map((goal) => ({ ...goal, lead: leadOf(goal.targets) })),
  );
  return withGoalListEdits(lists, edits);
}

export function goalsOfNote(notes: StoredNote[], edits: OutboxItem[], path: string) {
  return goalViews(notes, edits)
    .filter((goal) =>
      [...goal.projects, ...goal.people, ...goal.groups, ...goal.topics].some(
        (link) => link.path === path,
      ),
    )
    .map(({ path: at, title, areas }) => ({ path: at, title, areas }));
}
