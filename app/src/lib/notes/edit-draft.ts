import type { LinkedNote } from "./properties.ts";
import type { PriorityPick } from "./priority.ts";

export type EditField = "when" | "link" | "priority";

export interface EditValues {
  when?: string;
  link?: LinkedNote;
  priority?: PriorityPick;
}

export interface EditDraft {
  title: string;
  text: string;
  values: EditValues;
}

export function isSameEdit(a: EditDraft, b: EditDraft): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
