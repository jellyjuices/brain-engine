import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { LIVE_CLASSES } from "@/components/add-input/live-classes.ts";
import { useMentions } from "@/components/mention-suggestions/use-mentions.ts";
import { insertAt, type Insertion } from "@/lib/notes/insert.ts";
import type { Picked } from "@/lib/notes/live-marks.ts";
import { insertTrigger, pasteText, prefixLines, type Edit } from "@/lib/notes/markers.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { richSegments } from "@/lib/notes/rich-segments.ts";
import {
  BOLD,
  ITALIC,
  changedAt,
  parseRich,
  replaceText,
  richMarkdown,
  toggleStyle,
  wordAt,
} from "@/lib/notes/rich-text.ts";
import { editableField, editableText } from "@/lib/platform/editable.ts";
import { placeLiveCaret, renderLive } from "@/lib/platform/live-render.ts";

interface Typing {
  at: number;
  style: number;
}

interface Range {
  start: number;
  end: number;
}

interface Options {
  box: RefObject<HTMLDivElement | null>;
  from: string;
  seed: string;
  names: string[];
  tags: string[];
  setTags: (next: string[]) => void;
}

function insertEdit(value: string, start: number, end: number, add: Insertion): Edit {
  const next = insertAt(value, start, end, add);
  return { value: next.value, start: next.caret, end: next.caret };
}

export function usePageText({ box, from, seed, names, tags, setTags }: Options) {
  const [field] = useState(() => ({ current: editableField(box) }));
  const [first] = useState(() => parseRich(seed));
  const [text, setText] = useState(first.text);
  const rich = useRef(first);
  const picked = useRef<Picked>({ names: [...names], tags: [] });
  const typing = useRef<Typing | null>(null);
  const started = useRef(false);
  const mentions = useMentions({
    area: field,
    from,
    text,
    setText: write,
    tags,
    setTags,
    insert: pickText,
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    paint();
    requestAnimationFrame(() => box.current?.focus());
  });

  function pickText(s: Suggestion) {
    if (s.kind === "tag") return "";
    if (s.kind === "date") return s.value;
    picked.current.names.push(s.title);
    return `@${s.title}`;
  }

  function paint() {
    if (box.current)
      renderLive(box.current, richSegments(rich.current, picked.current), LIVE_CLASSES);
  }

  function take(next: string) {
    const at = changedAt(rich.current.text, next);
    const style = typing.current?.at === at ? typing.current.style : undefined;
    if (next !== rich.current.text) typing.current = null;
    rich.current = replaceText(rich.current, next, style);
  }

  function write(next: string) {
    take(next);
    paint();
    setText(next);
  }

  function selection(): Range {
    return { start: field.current.selectionStart, end: field.current.selectionEnd };
  }

  function place(start: number, end: number) {
    field.current.focus();
    if (box.current) placeLiveCaret(box.current, start, end, LIVE_CLASSES);
    mentions.track();
  }

  function apply(change: (value: string, start: number, end: number) => Edit, at = selection()) {
    const next = change(rich.current.text, at.start, at.end);
    write(next.value);
    place(next.start, next.end);
  }

  function style(bit: number) {
    const { start, end } = selection();
    const [wordStart, wordEnd] = wordAt(rich.current.text, start);
    if (start === end && wordStart === wordEnd) {
      const now =
        typing.current?.at === start ? typing.current.style : (rich.current.styles[start - 1] ?? 0);
      typing.current = { at: start, style: now ^ bit };
    } else {
      rich.current = toggleStyle(rich.current, start, end, bit).rich;
      typing.current =
        start === end ? { at: start, style: rich.current.styles[wordStart] ?? 0 } : null;
      paint();
    }
    place(start, end);
  }

  function insertFrom(ask: () => Promise<Insertion | null>) {
    const at = selection();
    void ask().then((add) => {
      if (add) apply((v, s, e) => insertEdit(v, s, e, add), at);
      else place(at.start, at.end);
    });
  }

  function onSelect() {
    const at = field.current.selectionStart;
    if (typing.current && typing.current.at !== at) typing.current = null;
    mentions.track();
  }

  function onInput(e: FormEvent) {
    const value = box.current ? editableText(box.current) : "";
    take(value);
    if (!(e.nativeEvent as InputEvent).isComposing) paint();
    setText(value);
    mentions.track();
  }

  function onPaste(e: ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text/plain");
    apply((v, s, en) => pasteText(v, s, en, pasted));
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape" && mentions.suggestions.length) {
      e.preventDefault();
      mentions.dismiss();
      return;
    }
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const bit = { b: BOLD, i: ITALIC }[e.key.toLowerCase()];
    if (!bit) return;
    e.preventDefault();
    style(bit);
  }

  function saved() {
    if (box.current) take(editableText(box.current));
    return { text: richMarkdown(rich.current), names: picked.current.names };
  }

  return {
    mentions,
    events: { onInput, onPaste, onSelect, onKeyDown },
    saved,
    insertFrom,
    bold: () => style(BOLD),
    italic: () => style(ITALIC),
    list: () => apply((v, s, e) => prefixLines(v, s, e, "- ")),
    tag: () => apply((v, s, e) => insertTrigger(v, s, e, "#")),
    link: () => apply((v, s, e) => insertTrigger(v, s, e, "@")),
    insert: (add: Insertion) => apply((v, s, e) => insertEdit(v, s, e, add)),
  };
}
