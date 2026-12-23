import { useState } from "react";
import type { GoalTieKind, GoalView } from "@shared/todos/index.ts";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import type { Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { tieChoices } from "@/lib/notes/goal-options.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import type { GoalOption } from "./goal-options-sheet.tsx";

const TIE_KINDS: GoalTieKind[] = ["related", "blockedBy", "blocking"];

interface GoalLinkStepProps {
  goal: GoalView;
  finish: Finish<GoalOption>;
  onBack: () => void;
}

export function GoalLinkStep({ goal, finish, onBack }: GoalLinkStepProps) {
  const notes = useNotes();
  const [kind, setKind] = useState<GoalTieKind>("related");
  const words = copy.goals.options;
  const choices = notes && tieChoices(goal, notes, kind);
  return (
    <>
      <SheetHead title={words.linkTitle(goal.title)} onBack={onBack} />
      <Chips>
        {TIE_KINDS.map((one) => (
          <Chip
            key={one}
            label={copy.goals.ties[one]}
            variant={one === kind ? "accent" : "tag"}
            pressed={one === kind}
            onClick={() => setKind(one)}
          />
        ))}
      </Chips>
      {choices?.length === 0 && <EmptyState size="sm" title={words.noOthers} />}
      {choices && choices.length > 0 && (
        <List variant="ghost" label={copy.goals.ties[kind]}>
          {choices.map(({ isTied, ...other }) => (
            <ListRow
              key={other.path}
              {...kindLook("goal")}
              title={other.title}
              checked={isTied}
              onClick={() => finish({ kind: "tie", other, tie: isTied ? "none" : kind })}
            />
          ))}
        </List>
      )}
    </>
  );
}
