import { useEffect, useRef } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { useNoteText } from "@/components/live-input/use-note-text.ts";
import { copy } from "@/content/index.ts";
import { useEscape } from "@/hooks/use-escape.ts";
import { addGoalTodo } from "@/lib/flows/goals/goal-link-flow.ts";
import { areaChoices } from "@/lib/notes/goal-draft.ts";
import { goalProperties, type GoalPageField, type KeptGoal } from "@/lib/notes/goal-edit.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { EditPage } from "@/screens/note/edit-page.tsx";
import { GoalEditLists } from "./goal-edit-lists.tsx";
import { pickAreas, pickGoalDay, pickWhy } from "./pick-goal-field.tsx";
import { useGoalSave } from "./use-goal-save.ts";

interface GoalEditorProps {
  goal: GoalView;
  latest: GoalView;
  notes: StoredNote[];
  kept: KeptGoal | null;
  onClose: () => void;
}

export function GoalEditor({ goal, latest, notes, kept, onClose }: GoalEditorProps) {
  const showText = useRef<(text: string) => void>(() => undefined);
  const { first, values, state, change } = useGoalSave(goal, kept, showText);
  const text = useNoteText({
    initial: first,
    from: goal.path,
    notes,
    onText: (description) => change({ description }),
    onSubmit: onClose,
  });
  useEscape(true, onClose);

  useEffect(() => {
    showText.current = (words) => {
      if (text.box.current) text.replace(words);
    };
  });

  async function openField(id: GoalPageField) {
    if (id === "link") {
      const areas = await pickAreas(values.areas);
      if (areas) change({ areas });
      return;
    }
    if (id === "why") {
      const why = await pickWhy(values.why);
      if (why !== null) change({ why });
      return;
    }
    const when = await pickGoalDay(values.title, values.when);
    if (when) change({ when });
  }

  return (
    <EditPage
      kind={copy.goals.kicker}
      saveState={state}
      title={values.title}
      onRename={(title) => change({ title })}
      onClose={onClose}
      properties={goalProperties(values, areaChoices(notes))}
      onOpen={(id) => void openField(id)}
      text={text}
      hint={copy.goals.writeAbout}
      onTodo={() => void addGoalTodo(goal.path)}
    >
      <GoalEditLists goal={latest} notes={notes} />
    </EditPage>
  );
}
