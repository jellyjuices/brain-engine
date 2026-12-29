import { useRef, useState, type RefObject } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { useAutosave } from "@/hooks/use-autosave.ts";
import {
  finishGoalEdit,
  keptGoal,
  sendGoalEdit,
  settleClash,
  startGoalEdit,
} from "@/lib/flows/goals/edit-goal-flow.ts";
import type { GoalValues, KeptGoal } from "@/lib/notes/goal-edit.ts";
import { storeDraft } from "@/lib/storage/drafts.ts";

export function goalDraftId(path: string): string {
  return `goal/${path}`;
}

export function useGoalSave(
  goal: GoalView,
  kept: KeptGoal | null,
  showText: RefObject<(text: string) => void>,
) {
  const [{ first, session }] = useState(() => startGoalEdit(goal, kept));
  const [values, setValues] = useState(first);
  const [state, setState] = useState<"open" | "saving" | "kept" | "sent">(kept ? "kept" : "open");
  const current = useRef(first);
  const id = goalDraftId(goal.path);

  function show(next: GoalValues) {
    current.current = next;
    setValues(next);
  }

  function change(changed: Partial<GoalValues>) {
    const next = { ...current.current, ...changed };
    show(next);
    setState("saving");
    saver.keep(keptGoal(session, next), () => {
      if (current.current === next) setState("kept");
    });
  }

  async function settle(): Promise<void> {
    await storeDraft(id, keptGoal(session, current.current));
    const settled = await settleClash(session, current.current);
    if (!settled) return setState("open");
    const isNewText = settled.description !== current.current.description;
    show(settled);
    if (isNewText) showText.current(settled.description);
    return send();
  }

  async function send(): Promise<void> {
    const next = current.current;
    const result = await sendGoalEdit(session, next);
    if (result === "failed") return settle();
    if (current.current !== next) return;
    saver.drop();
    setState(result);
  }

  const saver = useAutosave<KeptGoal>(id, { send, finish: () => finishGoalEdit(session) });

  return { first: first.description, values, state, change };
}
