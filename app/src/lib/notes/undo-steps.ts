import type { Rich } from "./rich-text.ts";

export interface Step {
  rich: Rich;
  caret: number;
}

export interface Steps {
  past: Step[];
  future: Step[];
  typing: boolean;
}

export const NO_STEPS: Steps = { past: [], future: [], typing: false };

const LIMIT = 200;

function isTyping(before: string, after: string) {
  const grew = after.length - before.length;
  if (Math.abs(grew) !== 1) return false;
  const [short, long] = grew > 0 ? [before, after] : [after, before];
  let at = 0;
  while (at < short.length && short[at] === long[at]) at++;
  return !/\s/.test(long[at] ?? "") && long.slice(at + 1) === short.slice(at);
}

export function recordStep(steps: Steps, before: Step, after: string): Steps {
  const typing = isTyping(before.rich.text, after);
  if (typing && steps.typing) return { ...steps, future: [] };
  return { past: [...steps.past, before].slice(-LIMIT), future: [], typing };
}

export function recordChange(steps: Steps, before: Step): Steps {
  return { past: [...steps.past, before].slice(-LIMIT), future: [], typing: false };
}

export function undoStep(steps: Steps, now: Step): { steps: Steps; step: Step } | null {
  const step = steps.past[steps.past.length - 1];
  if (!step) return null;
  return {
    step,
    steps: { past: steps.past.slice(0, -1), future: [...steps.future, now], typing: false },
  };
}

export function redoStep(steps: Steps, now: Step): { steps: Steps; step: Step } | null {
  const step = steps.future[steps.future.length - 1];
  if (!step) return null;
  return {
    step,
    steps: { past: [...steps.past, now], future: steps.future.slice(0, -1), typing: false },
  };
}
