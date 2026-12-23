import { useState } from "react";
import { useNotes } from "@/hooks/use-notes.ts";
import { activeGoalChip, goalGuesses, homeGuesses } from "@/lib/notes/home-guess.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import type { AddKind } from "./use-add-text.ts";

function withPicked(picked: Suggestion | null | undefined, guesses: Suggestion[]) {
  return picked && !guesses.some((g) => g.key === picked.key) ? [picked, ...guesses] : guesses;
}

export function useAddHomes(
  kind: AddKind,
  text: string,
  goalPath: string | null,
  onGoal: (path: string | null) => void,
) {
  const notes = useNotes();
  const [home, setHome] = useState<Suggestion | null>(null);
  const known = kind === "todo" ? notes : null;
  const goal = known && goalPath ? activeGoalChip(known, goalPath) : undefined;
  const homes = withPicked(home, known ? homeGuesses(known, text) : []);
  const goals = withPicked(goal, known ? goalGuesses(known, text) : []);
  const shown = [...homes.slice(0, 1), ...goals, ...homes.slice(1)];
  const picked = [home?.key, goal?.key].filter((key) => key !== undefined);

  function toggle(s: Suggestion) {
    if (s.kind === "goal") onGoal(goal?.key === s.key ? null : s.value);
    else setHome(home?.key === s.key ? null : s);
  }

  return { home, toward: goal?.value, shown, picked, toggle };
}
