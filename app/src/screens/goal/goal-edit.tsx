import { useEffect, useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useGoal } from "@/hooks/use-goal.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { leaveEditor } from "@/lib/flows/notes/edit-flow.ts";
import type { KeptGoal } from "@/lib/notes/goal-edit.ts";
import { readDraft } from "@/lib/storage/drafts.ts";
import { GoalEditor } from "./goal-editor.tsx";
import { GoalStates } from "./goal-states.tsx";
import { goalDraftId } from "./use-goal-save.ts";

export function GoalEdit({ path }: { path: string }) {
  const { goal, retry } = useGoal(path);
  const notes = useNotes();
  const [kept, setKept] = useState<KeptGoal | null>();
  const [opened, setOpened] = useState<GoalView>();
  const latest = goal.kind === "ready" ? goal.data : opened;
  if (!opened && latest) setOpened(latest);

  useEffect(() => {
    void readDraft<KeptGoal>(goalDraftId(path)).then(setKept);
  }, [path]);

  function close() {
    leaveEditor(path);
  }

  if (opened && latest && notes && kept !== undefined)
    return <GoalEditor goal={opened} latest={latest} notes={notes} kept={kept} onClose={close} />;
  return (
    <>
      <PageHeader kicker={copy.goals.kicker} title={opened?.title} onBack={close} />
      <GoalStates goal={opened ? { kind: "loading" } : goal} retry={retry} />
    </>
  );
}
