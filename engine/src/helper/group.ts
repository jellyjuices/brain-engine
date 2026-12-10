import { createHash } from "node:crypto";
import { type Note, titleOf } from "../core/notes.ts";
import type { GroupItem } from "../interface/api-types-jobs.ts";
import { flat } from "./guard.ts";
import { oneLine } from "./mark.ts";

export type ItemDraft = Omit<GroupItem, "id" | "subject">;

export interface Proposal {
  items: GroupItem[];
  counts: Record<string, number>;
  care?: boolean;
}

const idOf = (item: ItemDraft) =>
  createHash("sha256")
    .update([item.kind, item.into ?? (item.new ? `new:${item.new.type}:${item.new.name}` : ""), item.text, item.when ?? "", item.about ?? "", item.toward ?? ""].join("\n"))
    .digest("hex")
    .slice(0, 8);

export function groupItems(notes: readonly Note[], drafts: readonly ItemDraft[]): GroupItem[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const out = new Map<string, GroupItem>();
  for (const draft of drafts) {
    const item = { ...draft, text: oneLine(draft.text), from: flat(draft.from) };
    const id = idOf(item);
    const into = item.into ? byPath.get(item.into) : undefined;
    const goal = item.toward ? byPath.get(item.toward) : undefined;
    if (item.text && !out.has(id)) out.set(id, { id, ...item, ...(into && { subject: titleOf(into) }), ...(goal && { goal: titleOf(goal) }) });
  }
  return [...out.values()];
}

export const countOf = (items: readonly GroupItem[], kind: GroupItem["kind"]) => items.filter((i) => i.kind === kind).length;
