import { useEffect, useRef, useState } from "react";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import type { Insertion } from "@/lib/notes/insert.ts";
import type { Blocks, Picked } from "@/lib/notes/live-marks.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { pickLink } from "@/lib/notes/pick-link.ts";
import { SAMPLE_NOTES } from "./editor-fields.ts";

type SaveState = "open" | "saving" | "kept" | "sent";

export function useMockSave() {
  const [state, setState] = useState<SaveState>("open");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);
  function touch() {
    timers.current.forEach((t) => clearTimeout(t));
    setState("saving");
    timers.current = [
      window.setTimeout(() => setState("kept"), 800),
      window.setTimeout(() => setState("sent"), 3000),
    ];
  }
  return { state, touch };
}

interface MockBox {
  initial: string;
  blocks?: Blocks;
  tags?: string[];
  onTags?: (tags: string[]) => void;
  onText: (text: string) => void;
  askDate?: () => Promise<Insertion | null>;
}

function pickInText(picked: Suggestion, names: Picked) {
  return picked.kind === "tag" ? `#${picked.value}` : pickLink(picked, names);
}

export function useMockBox({
  initial,
  blocks = "note",
  tags = [],
  onTags = () => {},
  onText,
  askDate = pickDate,
}: MockBox) {
  const box = useRef<HTMLDivElement>(null);
  const words = useLiveText({
    box,
    from: "mock/editor.md",
    blocks,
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
  const actions = { ...words, date: () => words.insertFrom(askDate) };
  return { box, words, actions, pressed: toolPressed(words) };
}
