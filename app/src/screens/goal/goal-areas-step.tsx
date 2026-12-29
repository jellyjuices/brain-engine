import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { GoalAreas } from "@/components/goal-areas/goal-areas.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { areaChoices } from "@/lib/notes/goal-draft.ts";

interface GoalAreasStepProps {
  areas: string[];
  onPick: (areas: string[]) => void;
  onBack?: () => void;
}

export function GoalAreasStep({ areas, onPick, onBack }: GoalAreasStepProps) {
  const notes = useNotes();
  const [picked, setPicked] = useState(() => new Set(areas));
  if (!notes) return null;
  const choices = areaChoices(notes);

  function save() {
    const slugs = choices.map((area) => area.slug);
    const isChanged = slugs.some((slug) => picked.has(slug) !== areas.includes(slug));
    onPick(isChanged ? slugs.filter((slug) => picked.has(slug)) : areas);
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
