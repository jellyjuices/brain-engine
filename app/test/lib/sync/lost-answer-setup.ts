import { vi } from "vitest";
import type { GoalRow, GoalTarget, GoalView } from "@shared/todos/index.ts";
import { queueGoalFields, queueGoalTie, type GoalTiePayload } from "@/lib/sync/goal-writes.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { SAMPLE_GOAL } from "../../screens/goals/goal-fixture.ts";

export const GOAL = SAMPLE_GOAL.path;
export const CHANGED = "This goal changed since you read it.";

const SLEEP = { path: "goals/sleep-well.md", title: "Sleep well", areas: [] };

type Reply = () => Response;

export interface Case {
  name: string;
  write: () => Promise<OutboxItem>;
  refusal: [number, string];
  goal: Partial<GoalView>;
}

export function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

export function refuse([status, error]: Case["refusal"]): Reply {
  return () => reply(status, { error });
}

export function loseAnswer(): Response {
  throw new TypeError("offline");
}

export function serve(goal: Partial<GoalView>, writes: Reply[], read?: Reply) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    calls.push(url);
    if (!url.startsWith("/api/goals/")) return writes.shift()!();
    return read ? read() : reply(200, { ...SAMPLE_GOAL, hash: "after", ...goal });
  });
  return calls;
}

export function open(text: string): GoalRow {
  return { text, done: false };
}

export function ticked(text: string, doneAt = "2026-11-05"): GoalRow {
  return { text, done: true, doneAt };
}

export function target(line: GoalRow, rows: GoalRow[] = []): GoalTarget {
  return { ...line, path: GOAL, goal: GOAL, rows };
}

export function tie(kind: GoalTiePayload["kind"]) {
  const { path, title, areas } = SAMPLE_GOAL;
  return queueGoalTie({ path, to: SLEEP.path, kind, ends: [{ path, title, areas }, SLEEP] });
}

export function fields(change: object) {
  return queueGoalFields({ path: GOAL, base: "before", was: { status: "active" }, ...change });
}
