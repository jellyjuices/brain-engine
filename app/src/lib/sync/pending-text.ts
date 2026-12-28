import type { OutboxItem } from "./outbox.ts";
import { pendingGoalText } from "./pending-goal-text.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { copy } from "@/content/index.ts";

const CHANGE_WORD = {
  done: copy.toast.changeDone,
  move: copy.toast.changeMoved,
  drop: copy.toast.changeDeleted,
  edit: copy.toast.changeEdited,
};

const ADD_KINDS: ReadonlySet<string> = new Set(["inbox", "goal-todo", "win"]);

interface Fields {
  text?: string;
  title?: string;
  name?: string;
  path?: string;
  ref?: string;
  question?: string;
}

function isChange(kind: string): kind is keyof typeof CHANGE_WORD {
  return kind in CHANGE_WORD;
}

function nameOf(p: Fields, notes: StoredNote[]): string | undefined {
  const [refPath, ...refText] = p.ref?.split("::") ?? [];
  if (refText.length) return plainText(refText.join("::")).trim();
  const path = p.path ?? refPath;
  return p.title?.trim() || p.name?.trim() || notes.find((n) => n.path === path)?.title;
}

export function pendingText(item: OutboxItem, notes: StoredNote[] = []): string {
  const p = item.payload as Fields;
  const goalText = pendingGoalText(item);
  if (goalText) return goalText;
  if (ADD_KINDS.has(item.kind)) return p.text?.trim() || copy.toast.emptyAdd;
  if (item.kind === "journal") return p.title?.trim() || p.text?.trim() || copy.toast.emptyAdd;
  if (item.kind === "voice") return copy.voice.kept;
  if (item.kind === "voice-audio") return copy.voice.kept;
  if (p.question) return p.question;
  if (item.kind === "undo") return copy.common.undo;
  const name = nameOf(p, notes);
  if (isChange(item.kind)) return CHANGE_WORD[item.kind](name ?? copy.sync.aNote);
  const word = copy.sync.kindWord[item.kind] ?? copy.sync.kindWordOther;
  return name ? copy.sync.named(word, name) : word;
}
