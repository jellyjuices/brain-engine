import type { OutboxItem } from "./outbox.ts";
import { pendingGoalText } from "./pending-goal-text.ts";
import { copy } from "@/content/index.ts";

const CHANGE_WORD = {
  done: copy.toast.changeDone,
  move: copy.toast.changeMoved,
  drop: copy.toast.changeDropped,
  edit: copy.toast.changeEdited,
};

const ADD_KINDS: ReadonlySet<string> = new Set(["inbox", "goal-todo"]);

function isChange(kind: string): kind is keyof typeof CHANGE_WORD {
  return kind in CHANGE_WORD;
}

export function pendingText(item: OutboxItem): string {
  const p = item.payload as {
    text?: string;
    title?: string;
    path?: string;
    ref?: string;
    question?: string;
  };
  const goalText = pendingGoalText(item);
  if (goalText) return goalText;
  if (ADD_KINDS.has(item.kind)) return p.text?.trim() || copy.toast.emptyAdd;
  if (item.kind === "journal") return p.title?.trim() || p.text?.trim() || copy.toast.emptyAdd;
  if (item.kind === "voice") return copy.voice.kept;
  if (item.kind === "voice-audio") return copy.voice.kept;
  if (p.question) return p.question;
  const what = p.path ?? p.ref;
  if (item.kind === "undo") return copy.toast.changeUndo;
  return isChange(item.kind) ? CHANGE_WORD[item.kind](what ?? "") : item.kind;
}
