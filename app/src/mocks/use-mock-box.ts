import { useRef } from "react";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import type { TextBox } from "@/components/live-input/use-note-text.ts";
import { pickInText } from "@/lib/notes/pick-link.ts";
import { SAMPLE_NOTES } from "./editor-fields.ts";

interface MockBox {
  initial: string;
  tags?: string[];
  onTags?: (tags: string[]) => void;
  onText: (text: string) => void;
}

export function useMockBox({ initial, tags, onTags, onText }: MockBox): TextBox {
  const box = useRef<HTMLDivElement>(null);
  const words = useLiveText({
    box,
    from: "mock/editor.md",
    blocks: "note",
    initial,
    names: SAMPLE_NOTES.map((note) => note.title),
    notes: SAMPLE_NOTES,
    tags,
    inlineTags: true,
    setTags: onTags,
    pick: pickInText,
    kinds: null,
    onChange: onText,
  });
  const actions = { ...words, date: () => words.insertFrom(pickDate) };
  return { box, words, actions, pressed: toolPressed(words) };
}
