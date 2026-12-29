import type { GoalView } from "@shared/todos/index.ts";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { showEditDone } from "@/lib/flows/save/edit-done.ts";
import { quietSave, saveFlow } from "@/lib/flows/save/save-flow.ts";
import { areaChoices } from "@/lib/notes/goal-draft.ts";
import {
  changedValues,
  clashOf,
  clashText,
  goalValues,
  keptValues,
  type GoalValues,
  type KeptGoal,
} from "@/lib/notes/goal-edit.ts";
import { allNotes } from "@/lib/storage/store.ts";
import { changeFields } from "@/lib/sync/goal-field-edits.ts";
import { goalPatch } from "@/lib/sync/goal-patch.ts";
import { queueGoalFields } from "@/lib/sync/goal-writes.ts";
import { fetchGoal } from "@/lib/sync/goals-api.ts";
import { landedHash } from "@/lib/sync/landed-paths.ts";
import { flush, has, isSending, remove } from "@/lib/sync/outbox.ts";

interface SentFields {
  id: string;
  fields: Partial<GoalValues>;
}

export interface GoalSession {
  opened: GoalValues;
  seen: GoalView;
  waiting?: SentFields;
  landedId?: string;
}

export function startGoalEdit(goal: GoalView, kept: KeptGoal | null) {
  const { first, seen } = keptValues(goal, kept);
  const session: GoalSession = { opened: goalValues(goal), seen };
  return { first, session };
}

export function keptGoal({ seen, waiting }: GoalSession, values: GoalValues): KeptGoal {
  return { values, seen: { ...goalValues(seen), ...waiting?.fields }, base: seen.hash ?? "" };
}

function landedGoal(seen: GoalView, { id, fields }: SentFields): GoalView {
  const { path, hash } = seen;
  const saved = changeFields(seen, { path, base: "", ...fields }, "");
  return { ...saved, hash: landedHash(id) ?? hash };
}

async function settleWaiting(session: GoalSession): Promise<void> {
  const { waiting } = session;
  if (!waiting) return;
  if (isSending(waiting.id)) await flush();
  session.waiting = undefined;
  if (await has(waiting.id)) {
    await remove(waiting.id);
    return;
  }
  session.landedId = waiting.id;
  session.seen = landedGoal(session.seen, waiting);
}

function hasNone(fields: Partial<GoalValues>): boolean {
  return Object.keys(fields).length === 0;
}

export async function sendGoalEdit(session: GoalSession, next: GoalValues) {
  await settleWaiting(session);
  const { seen } = session;
  const fields = changedValues(goalValues(seen), next);
  if (hasNone(fields)) return "sent";
  const { state, item } = await quietSave(() => queueGoalFields(goalPatch(seen, fields)));
  if (state === "failed") {
    if (item) await remove(item.id);
    return state;
  }
  session.waiting = { id: item.id, fields };
  return state;
}

export async function settleClash(
  session: GoalSession,
  mine: GoalValues,
): Promise<GoalValues | null> {
  const latest = await fetchGoal(session.seen.path);
  if (latest.kind !== "ready") return null;
  const seen = goalValues(session.seen);
  const theirs = goalValues(latest.data);
  const clash = clashOf(seen, mine, theirs);
  if (hasNone(clash)) return null;
  const body = copy.goals.serverHas(clashText(clash, areaChoices(await allNotes())));
  const choice = await confirmSheet(copy.notes.conflictTitle, body, [
    { id: "server", label: copy.notes.keepServer, variant: "outlined" },
    { id: "mine", label: copy.notes.keepYours },
  ]);
  if (!choice) return null;
  session.seen = latest.data;
  return { ...theirs, ...changedValues(seen, mine), ...(choice === "server" && clash) };
}

async function revertGoalEdit(session: GoalSession): Promise<void> {
  await settleWaiting(session);
  const { opened, seen } = session;
  const fields = changedValues(goalValues(seen), opened);
  if (hasNone(fields)) {
    toast(copy.toast.undone);
    return;
  }
  await saveFlow(() => queueGoalFields(goalPatch(seen, fields)), {
    message: copy.toast.undone,
    undo: false,
  });
}

export async function finishGoalEdit(session: GoalSession): Promise<void> {
  const { waiting, landedId, seen } = session;
  const lastId = waiting?.id ?? landedId;
  if (!lastId) return;
  const title = waiting?.fields.title ?? seen.title;
  await showEditDone(lastId, title, () => void revertGoalEdit(session));
}
