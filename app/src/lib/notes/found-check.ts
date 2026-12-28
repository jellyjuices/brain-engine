import type { Group, GroupItem, NewSubject } from "@shared/groups/index.ts";
import { splitWhen } from "@shared/todos/index.ts";
import type { KeepPayload } from "@/lib/sync/group-writes.ts";
import { copy } from "@/content/index.ts";
import { hasAreaColour } from "@/lib/design/area-mix.ts";
import { areasOf } from "./goals.ts";
import { kindLook, typeLook, type KindLook } from "./kinds.ts";
import { longDate, slugOf, type StoredNote } from "./model.ts";
import { whenLabel, type WhenLabel } from "./when-label.ts";

export type Move = { path: string; title: string } | NewSubject;

export interface PlaceTag {
  look: KindLook;
  tint?: string;
}

export interface CheckDraft {
  run: number;
  removed: string[];
  moved: Record<string, Move>;
}

export interface CheckItem extends GroupItem {
  place?: string;
  tag: PlaceTag;
  kept: boolean;
  fresh?: boolean;
}

export function freshDraft(run: number, items: readonly GroupItem[] = []): CheckDraft {
  return { run, removed: items.filter((i) => i.repeat).map((i) => i.id), moved: {} };
}

function subjectTag(n: StoredNote | undefined): PlaceTag {
  if (!n) return { look: kindLook("note") };
  const areas = n.type === "Area" ? [slugOf(n.path)] : areasOf(n);
  const tint = areas.find(hasAreaColour);
  return { look: typeLook(n.type), ...(tint && { tint }) };
}

export function subjectMove(n: StoredNote): Move {
  return { path: n.path, title: n.title };
}

export function toggled(draft: CheckDraft, id: string): CheckDraft {
  const removed = draft.removed.includes(id)
    ? draft.removed.filter((r) => r !== id)
    : [...draft.removed, id];
  return { ...draft, removed };
}

export function movedTo(draft: CheckDraft, id: string, move: Move): CheckDraft {
  return {
    ...draft,
    removed: draft.removed.filter((r) => r !== id),
    moved: { ...draft.moved, [id]: move },
  };
}

function placeOf(item: GroupItem, move: Move | undefined, notes: Map<string, StoredNote>) {
  if (item.kind === "goal_idea")
    return { place: copy.found.goals, tag: { look: kindLook("goal") } };
  if (move)
    return "path" in move
      ? { place: move.title, tag: subjectTag(notes.get(move.path)) }
      : { place: move.name, tag: { look: typeLook(move.type) }, fresh: true };
  if (item.new)
    return { place: item.new.name, tag: { look: typeLook(item.new.type) }, fresh: true };
  const into = item.into ? notes.get(item.into) : undefined;
  return { place: item.subject ?? into?.title, tag: subjectTag(into) };
}

export function checkItems(group: Group, draft: CheckDraft, notes: StoredNote[]): CheckItem[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  return (group.items ?? []).map((item) => {
    const move = draft.moved[item.id];
    const { place, tag, fresh } = placeOf(item, move, byPath);
    return {
      ...item,
      ...(place && { place }),
      ...(fresh && { fresh }),
      tag,
      check: move ? false : item.check,
      kept: !draft.removed.includes(item.id),
    };
  });
}

export function keptPlaces(items: CheckItem[]): string[] {
  return [...new Set(items.filter((i) => i.kept && i.place).map((i) => i.place!))];
}

export function onePlace(items: CheckItem[]): string | undefined {
  const kept = items.filter((i) => i.kept);
  return new Set(kept.map((i) => i.place)).size === 1 ? kept[0]?.place : undefined;
}

export function keepPayload(group: Group, draft: CheckDraft, items: CheckItem[]): KeepPayload {
  const keep = items.filter((i) => i.kept).map((i) => i.id);
  const moves = keep.flatMap((id) => {
    const move = draft.moved[id];
    return move ? [[id, move] as const] : [];
  });
  const into = Object.fromEntries(moves.flatMap(([id, m]) => ("path" in m ? [[id, m.path]] : [])));
  const fresh = Object.fromEntries(
    moves.flatMap(([id, m]) => ("path" in m ? [] : [[id, { type: m.type, name: m.name }]])),
  );
  return {
    id: group.id,
    run: group.run,
    keep,
    into,
    ...(Object.keys(fresh).length > 0 && { new: fresh }),
    ...(group.kind === "split" && { note: group.source.note }),
  };
}

export function sourceLine(group: Group, notes: StoredNote[]): string {
  const { note, title, question } = group.source;
  if (group.kind === "intake_summary")
    return copy.found.answerSource(question ?? title, dayOf(group.made));
  if (group.kind === "enrich") return copy.found.resourceSource(title, dayOf(group.made));
  const date = notes.find((n) => n.path === note)?.meta.date;
  const day = dayOf(typeof date === "string" ? date : group.made);
  return note.startsWith("journal/")
    ? copy.found.journalSource(title, day)
    : copy.found.resourceSource(title, day);
}

function dayOf(stamp: string): string {
  return longDate(stamp.slice(0, 10));
}

export function whenOfWord(word: string | undefined, now: string): WhenLabel | undefined {
  const when = word ? splitWhen(`${word}: x`, now).when : undefined;
  if (!when || when.kind === "note") return undefined;
  if (when.kind === "waiting") return whenLabel({ waiting: true }, now);
  return whenLabel({ due: when.kind === "someday" ? "someday" : when.due }, now);
}
