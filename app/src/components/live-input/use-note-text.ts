import { useRef, useState, type RefObject } from "react";
import type { AddToolbarActions, AddToolbarPressed } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import type { Insertion } from "@/lib/notes/insert.ts";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import type { Blocks } from "@/lib/notes/live-marks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { pickInText } from "@/lib/notes/pick-link.ts";
import { useLiveText } from "./use-live-text.ts";

export interface TextBox {
  box: RefObject<HTMLDivElement | null>;
  words: ReturnType<typeof useLiveText>;
  actions: AddToolbarActions;
  pressed: AddToolbarPressed;
}

export interface NoteTextOptions {
  initial: string;
  from: string;
  notes: StoredNote[];
  blocks?: Blocks;
  askDate?: () => Promise<Insertion | null>;
  onText: (text: string) => void;
  onSubmit?: () => void;
}

export function useNoteText({
  initial,
  from,
  notes,
  blocks = "note",
  askDate = pickDate,
  onText,
  onSubmit,
}: NoteTextOptions): TextBox & { replace: (text: string) => void } {
  const box = useRef<HTMLDivElement>(null);
  const [seed] = useState(() => linksAsNames(initial, from, notes));
  const words = useLiveText({
    box,
    from,
    blocks,
    initial: seed.text,
    names: seed.names,
    notes,
    inlineTags: true,
    pick: pickInText,
    kinds: null,
    onChange: (markdown) => onText(namesAsLinks(markdown, from, words.names(), notes)),
    onSubmit,
  });
  const actions = { ...words, date: () => words.insertFrom(askDate) };

  function replace(text: string) {
    const named = linksAsNames(text, from, notes);
    words.replace(named.text, named.names);
  }

  return { box, words, actions, pressed: toolPressed(words), replace };
}
