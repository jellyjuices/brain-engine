import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { GoalAreas } from "@/components/goal-areas/goal-areas.tsx";
import type { Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { areaChoices } from "@/lib/notes/goal-draft.ts";
import type { GoalOption } from "./goal-options-sheet.tsx";

interface GoalAreasStepProps {
  goal: GoalView;
  finish: Finish<GoalOption>;
  onBack: () => void;
}

export function GoalAreasStep({ goal, finish, onBack }: GoalAreasStepProps) {
  const notes = useNotes();
  const [picked, setPicked] = useState(() => new Set(goal.areas));
  if (!notes) return null;
  const choices = areaChoices(notes);

  function save() {
    const slugs = choices.map((area) => area.slug);
    const isChanged = slugs.some((slug) => picked.has(slug) !== goal.areas.includes(slug));
    const areas = isChanged ? slugs.filter((slug) => picked.has(slug)) : goal.areas;
    finish({ kind: "areas", areas });
  }

  return (
    <>
      <SheetHead title={copy.goals.options.areas} onBack={onBack} />
      <GoalAreas areas={choices} picked={picked} onChange={setPicked} />
      <SheetActions>
        <Button onClick={save}>{copy.common.save}</Button>
      </SheetActions>
    </>
  );
}
