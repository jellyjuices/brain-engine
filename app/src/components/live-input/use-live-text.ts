import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { LIVE_CLASSES } from "@/components/add-input/live-classes.ts";
import { useMentions } from "@/components/mention-suggestions/use-mentions.ts";
import { NO_FORMATS, formatState, type FormatState } from "@/lib/notes/format-state.ts";
import { insertEdit, type Insertion } from "@/lib/notes/insert.ts";
import { withTagsIn, type Blocks, type Picked } from "@/lib/notes/live-marks.ts";
import { insertTrigger, pasteText, prefixLines, type Edit } from "@/lib/notes/markers.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { richSegments } from "@/lib/notes/rich-segments.ts";
import { BOLD, ITALIC, richMarkdown } from "@/lib/notes/rich-text.ts";
import { redoStep, undoStep } from "@/lib/notes/undo-steps.ts";
import { editableField, editableText } from "@/lib/platform/editable.ts";
import { liveKey } from "@/lib/platform/keys.ts";
import { placeLiveCaret, renderLive } from "@/lib/platform/live-render.ts";
import { useRichState } from "./use-rich-state.ts";

export interface LiveTextOptions {
  box: RefObject<HTMLDivElement | null>;
  from: string;
  blocks: Blocks;
  initial?: string;
  names?: string[];
  tags?: string[];
  inlineTags?: boolean;
  setTags?: (next: string[]) => void;
  pick: (s: Suggestion, picked: Picked) => string;
  kinds?: readonly string[] | null;
  notes?: StoredNote[];
  onChange?: (markdown: string) => void;
  onSubmit?: () => void;
}

export function useLiveText(options: LiveTextOptions) {
  const { box, blocks } = options;
  const state = useRichState(options.initial ?? "", options.names ?? []);
  const { rich, picked, typing, caret } = state;
  const [field] = useState(() => ({ current: editableField(box) }));
  const [text, setText] = useState(state.first.text);
  const [formats, setFormats] = useState<FormatState>(NO_FORMATS);
  const started = useRef(false);
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const mentions = useMentions({
    area: field,
    from: options.from,
    text,
    setText: write,
    tags: options.tags,
    setTags: options.setTags,
    insert: (s) => options.pick(s, picked.current),
    kinds: options.kinds,
    notes: options.notes,
  });

  useLayoutEffect(() => {
    if (started.current) return;
    started.current = true;
    paint();
  });

  function paint() {
    if (!box.current) return;
    const named = options.inlineTags
      ? withTagsIn(rich.current.text, picked.current)
      : picked.current;
    renderLive(box.current, richSegments(rich.current, named, blocks), LIVE_CLASSES);
  }

  function emit() {
    latest.current.onChange?.(richMarkdown(rich.current));
  }

  function write(next: string) {
    state.take(next);
    paint();
    setText(next);
    emit();
  }

  function selection() {
    return { start: field.current.selectionStart, end: field.current.selectionEnd };
  }

  function sync() {
    state.moveCaret(field.current.selectionStart);
    setFormats(
      formatState(rich.current, typing.current, caret.current, field.current.selectionEnd),
    );
  }

  function place(start: number, end: number) {
    field.current.focus();
    if (box.current) placeLiveCaret(box.current, start, end, LIVE_CLASSES);
    mentions.track();
    sync();
  }

  function apply(change: (value: string, start: number, end: number) => Edit, at = selection()) {
    const next = change(rich.current.text, at.start, at.end);
    write(next.value);
    place(next.start, next.end);
  }

  function style(bit: number) {
    const { start, end } = selection();
    if (state.toggle(start, end, bit)) {
      paint();
      emit();
    }
    place(start, end);
  }

  function jump(go: typeof undoStep) {
    const at = state.jump(go);
    if (at === null) return;
    paint();
    setText(rich.current.text);
    emit();
    place(at, at);
  }

  function replace(markdown: string, names: string[]) {
    state.replace(markdown, names);
    paint();
    setText(rich.current.text);
    emit();
  }

  function insertFrom(ask: () => Promise<Insertion | null>) {
    const at = selection();
    void ask().then((add) => {
      if (add) apply((v, s, e) => insertEdit(v, s, e, add), at);
      else place(at.start, at.end);
    });
  }

  function onSelect() {
    state.leaveTyping(field.current.selectionStart);
    mentions.track();
    sync();
  }

  function onInput(e: FormEvent) {
    state.take(box.current ? editableText(box.current) : "");
    if (!(e.nativeEvent as InputEvent).isComposing) paint();
    setText(rich.current.text);
    emit();
    mentions.track();
    sync();
  }

  function onPaste(e: ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text/plain");
    apply((v, s, en) => pasteText(v, s, en, pasted));
  }

  const keyActions = {
    bold: () => style(BOLD),
    italic: () => style(ITALIC),
    undo: () => jump(undoStep),
    redo: () => jump(redoStep),
    submit: options.onSubmit && (() => latest.current.onSubmit?.()),
  };

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape" && mentions.suggestions.length) {
      e.preventDefault();
      mentions.dismiss();
      return;
    }
    const key = liveKey(e);
    const run = key && keyActions[key];
    if (!run) return;
    e.preventDefault();
    run();
  }

  function read() {
    if (box.current) state.take(editableText(box.current));
    return richMarkdown(rich.current);
  }

  return {
    text,
    mentions,
    formats,
    events: { onInput, onPaste, onSelect, onKeyDown },
    read,
    names: () => picked.current.names,
    replace,
    insertFrom,
    insert: (add: Insertion) => apply((v, s, e) => insertEdit(v, s, e, add)),
    bold: () => style(BOLD),
    italic: () => style(ITALIC),
    list: () => apply((v, s, e) => prefixLines(v, s, e, "- ")),
    tag: () => apply((v, s, e) => insertTrigger(v, s, e, "#")),
    link: () => apply((v, s, e) => insertTrigger(v, s, e, "@")),
  };
}
