import { useState, type FormEvent, type RefObject } from "react";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { setWhenWord } from "@/lib/notes/capture.ts";
import { pullTags } from "@/lib/notes/markers.ts";
import { pickedText } from "./picked-text.ts";
import { useAddDate } from "./use-add-date.ts";

export type AddKind = "todo" | "journal";

export interface Saved {
  text: string;
  tags: string[];
  date: string | null;
}

export function useAddText(
  box: RefObject<HTMLDivElement | null>,
  kind: AddKind,
  initial: string | undefined,
  onSubmit: () => void,
  initialTags: string[] = [],
  onChange?: (markdown: string) => void,
) {
  const [tags, setTags] = useState<string[]>(initialTags);
  const when = useAddDate();
  const live = useLiveText({
    box,
    from: "inbox/new.md",
    blocks: kind === "journal" ? "lists" : "none",
    initial,
    tags,
    setTags,
    pick: (s, picked) => pickedText(s, picked, when.set),
    onSubmit,
    onChange,
  });

  function onInput(e: FormEvent) {
    live.events.onInput(e);
    when.close();
  }

  function saved(): Saved {
    const value = live.read().trim();
    if (kind === "journal") return { text: value, tags: [], date: when.date };
    const todo = pullTags(value, tags);
    const dated = when.date && todo.text ? setWhenWord(todo.text, when.date) : todo.text;
    return { text: dated, tags: todo.tags, date: null };
  }

  return {
    ...live,
    tags,
    when,
    events: { ...live.events, onInput },
    saved,
    date: when.toggle,
  };
}
