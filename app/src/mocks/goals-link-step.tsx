import { useState } from "react";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { useGoalsMock } from "./goals-context.ts";
import { linksOf } from "./goals-links.ts";
import type { Goal, TieWord } from "./goals-types.ts";
import { GOALS_WORDS as W, SHEET_WORDS as S } from "./goals-words.ts";

const TIE_WORDS: TieWord[] = ["related", "blockedBy", "blocking"];

export function LinkStep({ goal, onBack }: { goal: Goal; onBack: () => void }) {
  const { closeSheet, goals, link, ties } = useGoalsMock();
  const [word, setWord] = useState<TieWord>("related");
  const linked = new Set(linksOf(goal, goals, ties).map((l) => l.goalId));
  const free = goals.filter((other) => other.id !== goal.id && !linked.has(other.id));
  return (
    <>
      <SheetHead title={S.linkTitle(goal.title)} onBack={onBack} />
      <Chips>
        {TIE_WORDS.map((tie) => (
          <Chip
            key={tie}
            label={W.ties[tie]}
            variant={tie === word ? "accent" : "tag"}
            onClick={() => setWord(tie)}
          />
        ))}
      </Chips>
      <List variant="ghost" label={W.ties[word]}>
        {free.map((other) => (
          <ListRow
            key={other.id}
            {...kindLook("goal")}
            title={other.title}
            onClick={() => {
              link(goal.id, other.id, word);
              closeSheet();
              toast(W.ties[word], { detail: other.title });
            }}
          />
        ))}
      </List>
    </>
  );
}
