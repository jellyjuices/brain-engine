import type { KindName } from "@/lib/notes/kinds.ts";
import type { Goal, Tie, TieWord } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";

export interface GoalLink {
  label: string;
  kind: KindName;
  title: string;
  note?: string;
  goalId?: string;
}

const TIE_ORDER: TieWord[] = ["blockedBy", "blocking", "related"];

function tieWord(tie: Tie, id: string): TieWord {
  if (!tie.blocks) return "related";
  return tie.to === id ? "blockedBy" : "blocking";
}

export function makeTie(id: string, other: string, word: TieWord): Tie {
  return word === "blockedBy"
    ? { from: other, to: id, blocks: true }
    : { from: id, to: other, blocks: word === "blocking" };
}

export function linksOf(goal: Goal, goals: Goal[], ties: Tie[]): GoalLink[] {
  const tied = ties
    .filter((tie) => tie.from === goal.id || tie.to === goal.id)
    .flatMap((tie) => {
      const other = goals.find((g) => g.id === (tie.from === goal.id ? tie.to : tie.from));
      return other ? [{ word: tieWord(tie, goal.id), other }] : [];
    });
  return [
    ...(goal.people ?? []).map((person) => ({
      label: W.people,
      kind: "person" as const,
      title: person.name,
      note: person.note,
    })),
    ...TIE_ORDER.flatMap((word) =>
      tied
        .filter((tie) => tie.word === word)
        .map(({ other }) => ({
          label: W.ties[word],
          kind: "goal" as const,
          title: other.title,
          goalId: other.id,
        })),
    ),
    ...(goal.notes ?? []),
  ];
}

export function inOrder(goals: Goal[], order: string[] | null): Goal[] {
  const active = goals.filter((goal) => !goal.stop);
  if (order) return active.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return active.sort(
    (a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || b.moved.localeCompare(a.moved),
  );
}
