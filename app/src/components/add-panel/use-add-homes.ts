import { useState } from "react";
import { useNotes } from "@/hooks/use-notes.ts";
import { homeGuesses } from "@/lib/notes/home-guess.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import type { AddKind } from "./use-add-text.ts";

export function useAddHomes(kind: AddKind, text: string) {
  const notes = useNotes();
  const [home, setHome] = useState<Suggestion | null>(null);
  const guesses = kind === "todo" && notes ? homeGuesses(notes, text) : [];
  const shown = home && !guesses.some((g) => g.key === home.key) ? [home, ...guesses] : guesses;
  return { home, setHome, shown };
}
