import { useEffect, useRef, useState } from "react";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { pickLink } from "@/lib/notes/pick-link.ts";

export type SaveState = "open" | "saving" | "kept" | "sent";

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
  return { state, touch, reset: () => setState("open") };
}

export function useMockBox(initial: string, onChange?: () => void) {
  const box = useRef<HTMLDivElement>(null);
  const [tags, setTags] = useState<string[]>([]);
  const words = useLiveText({
    box,
    from: "mock/editor.md",
    blocks: "note",
    initial,
    tags,
    setTags,
    pick: pickLink,
    kinds: null,
    onChange: () => onChange?.(),
  });
  const actions = { ...words, date: () => words.insertFrom(pickDate) };
  return { box, words, actions, pressed: toolPressed(words) };
}
