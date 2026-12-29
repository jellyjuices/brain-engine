import type { GoalView } from "@shared/todos/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { deleteNote } from "@/lib/flows/notes/delete-note-flow.ts";
import { openEditor } from "@/lib/flows/notes/edit-flow.ts";
import {
  dateGoal,
  pauseGoal,
  saveGoalField,
  stopGoal,
  tieGoals,
} from "@/lib/flows/goals/goal-fields-flow.ts";
import { editTarget } from "@/lib/flows/goals/target-flow.ts";
import { changesAreas } from "@/lib/notes/goal-options.ts";
import { go } from "@/lib/platform/router.ts";
import { getNote } from "@/lib/storage/store.ts";
import { editGoalField } from "./edit-goal-field.ts";
import { goalOptionsSheet, type GoalOption } from "./goal-options-sheet.tsx";

async function deleteGoal(goal: GoalView): Promise<void> {
  const note = await getNote(goal.path);
  if (!note) {
    toast(copy.toast.failed, { tone: "error" });
    return;
  }
  if (await deleteNote(note)) go("/goals", true);
}

async function saveAreas(goal: GoalView, areas: string[]): Promise<void> {
  if (changesAreas(goal, areas)) await saveGoalField(goal, { areas }, copy.goals.options.areas);
}

async function saveDate(goal: GoalView, day: string): Promise<void> {
  if (day !== goal.when) await dateGoal(goal, day);
}

type GoalChange = Exclude<GoalOption, { kind: "edit" }>;

async function apply(goal: GoalView, option: GoalChange): Promise<unknown> {
  switch (option.kind) {
    case "why":
    case "title":
      return editGoalField(goal, option.kind);
    case "target":
      return editTarget(goal);
    case "areas":
      return saveAreas(goal, option.areas);
    case "date":
      return saveDate(goal, option.day);
    case "pause":
      return pauseGoal(goal, option.day);
    case "tie":
      return tieGoals(goal, option.other, option.tie);
    case "delete":
      return deleteGoal(goal);
    default:
      return stopGoal(goal, option.kind);
  }
}

export async function openGoalOptions(goal: GoalView): Promise<void> {
  const option = await goalOptionsSheet(goal);
  if (option?.kind === "edit") await openEditor(goal.path);
  else if (option) await apply(goal, option);
}
