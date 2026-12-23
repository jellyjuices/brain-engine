import { rowWords } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import type { GoalRequest } from "@/lib/notes/goal-draft.ts";
import type { TargetRequest } from "@/lib/notes/target-draft.ts";
import type { CrossOffPayload, GoalTiePayload } from "./goal-writes.ts";
import type { OutboxItem } from "./outbox.ts";

type Words = (payload: never) => string;

const words = copy.goals.waiting;

function crossOffText({ text, row }: CrossOffPayload): string {
  return copy.toast.changeDone(row === undefined ? text : rowWords(text, row));
}

function targetText(request: TargetRequest): string {
  if ("remove" in request) return copy.toast.changeDropped(request.was);
  const { text, was } = request;
  return was === undefined ? words.newTarget(text) : copy.toast.changeEdited(text);
}

function tieText({ kind, ends: [, other] }: GoalTiePayload): string {
  return kind === "none" ? words.unlinked(other.title) : words.linked(other.title);
}

const GOAL_WORDS: Record<string, Words> = {
  goal: ({ title }: GoalRequest) => words.newGoal(title),
  "decline-idea": () => copy.goals.ideas.removed,
  "goal-fields": () => words.changed,
  "goal-order": () => copy.goals.moved,
  "goal-ties": tieText,
  "cross-off": crossOffText,
  targets: targetText,
};

export function pendingGoalText(item: OutboxItem): string | undefined {
  return GOAL_WORDS[item.kind]?.(item.payload as never);
}
