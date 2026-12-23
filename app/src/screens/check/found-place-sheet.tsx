import { useState } from "react";
import type { NewSubject } from "@shared/groups/index.ts";
import { ListRow } from "@/components/list/list-row.tsx";
import { List } from "@/components/list/list.tsx";
import { noteItems } from "@/components/picker-sheet/picker-sheet.tsx";
import {
  SubjectPickerBody,
  type SubjectPick,
} from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import type { SearchItem } from "@/components/search-list/search-list.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { isPickable } from "@/lib/notes/types.ts";
import { copy } from "@/content/index.ts";
import { FoundGoalStep } from "./found-goal-step.tsx";

export type PlacePick = SubjectPick | { goal: string };

interface Props {
  items: SearchItem<StoredNote>[];
  fresh: NewSubject[];
  goals: StoredNote[];
  current: string;
  onPick: (pick: PlacePick) => void;
}

function FoundPlaceBody({ items, fresh, goals, current, onPick }: Props) {
  const [aiming, setAiming] = useState(false);
  if (aiming)
    return (
      <FoundGoalStep
        goals={goals}
        current={current}
        onBack={() => setAiming(false)}
        onPick={(goal) => onPick({ goal })}
      />
    );
  const name = goals.find((g) => g.path === current)?.title;
  const goalRow = (
    <List variant="ghost">
      <ListRow
        {...kindLook("goal")}
        title={name ?? copy.found.noGoal}
        sub={copy.found.goal}
        chevron
        clamp
        onClick={() => setAiming(true)}
      />
    </List>
  );
  return (
    <SubjectPickerBody
      title={copy.sort.pickSubject}
      items={items}
      fresh={fresh}
      onPick={onPick}
      lead={goalRow}
    />
  );
}

export async function pickFoundPlace(
  fresh: NewSubject[],
  goals: StoredNote[],
  current: string,
): Promise<PlacePick | null> {
  const items = await noteItems(isPickable);
  return openSheet<PlacePick>(copy.sort.pickSubject, (finish) => (
    <FoundPlaceBody items={items} fresh={fresh} goals={goals} current={current} onPick={finish} />
  ));
}
