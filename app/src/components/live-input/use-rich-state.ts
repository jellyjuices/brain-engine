import { useRef, useState } from "react";
import type { Picked } from "@/lib/notes/live-marks.ts";
import {
  changedAt,
  parseRich,
  replaceText,
  toggleStyle,
  wordAt,
  type Rich,
} from "@/lib/notes/rich-text.ts";
import {
  NO_STEPS,
  recordChange,
  recordStep,
  type Steps,
  type Step,
} from "@/lib/notes/undo-steps.ts";

interface Typing {
  at: number;
  style: number;
}

type Hop = (steps: Steps, now: Step) => { steps: Steps; step: Step } | null;

export function useRichState(initial: string, names: string[]) {
  const [first] = useState(() => parseRich(initial, names));
  const rich = useRef<Rich>(first);
  const picked = useRef<Picked>({ names: [...names], tags: [] });
  const typing = useRef<Typing | null>(null);
  const steps = useRef(NO_STEPS);
  const caret = useRef(first.text.length);

  function take(next: string) {
    if (next === rich.current.text) return;
    const at = changedAt(rich.current.text, next);
    const style = typing.current?.at === at ? typing.current.style : undefined;
    steps.current = recordStep(steps.current, { rich: rich.current, caret: caret.current }, next);
    typing.current = null;
    rich.current = replaceText(rich.current, next, style);
  }

  function toggle(start: number, end: number, bit: number) {
    const [wordStart, wordEnd] = wordAt(rich.current.text, start);
    if (start === end && wordStart === wordEnd) {
      const now =
        typing.current?.at === start ? typing.current.style : (rich.current.styles[start - 1] ?? 0);
      typing.current = { at: start, style: now ^ bit };
      return false;
    }
    steps.current = recordChange(steps.current, { rich: rich.current, caret: caret.current });
    rich.current = toggleStyle(rich.current, start, end, bit).rich;
    typing.current =
      start === end ? { at: start, style: rich.current.styles[wordStart] ?? 0 } : null;
    return true;
  }

  function replace(markdown: string, names: string[]) {
    steps.current = recordChange(steps.current, { rich: rich.current, caret: caret.current });
    picked.current.names.push(...names);
    rich.current = parseRich(markdown, picked.current.names);
    typing.current = null;
  }

  function moveCaret(at: number) {
    caret.current = at;
  }

  function leaveTyping(at: number) {
    if (typing.current && typing.current.at !== at) typing.current = null;
  }

  function jump(go: Hop) {
    const hop = go(steps.current, { rich: rich.current, caret: caret.current });
    if (!hop) return null;
    steps.current = hop.steps;
    rich.current = hop.step.rich;
    typing.current = null;
    return hop.step.caret;
  }

  return {
    first,
    rich,
    picked,
    typing,
    caret,
    take,
    toggle,
    replace,
    moveCaret,
    leaveTyping,
    jump,
  };
}
