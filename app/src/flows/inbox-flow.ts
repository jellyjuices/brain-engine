import { captureText } from "@shared/line/index.ts";
import { fold } from "@shared/search/index.ts";
import type { SubjectPick } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { clip, inboxText, knownDay } from "@/lib/notes/capture.ts";
import { referenceHome } from "@/lib/notes/home-guess.ts";
import { inboxSheet, type InboxStep } from "@/components/inbox-sheet/inbox-sheet.tsx";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { allNotes, getNote, putNotes } from "@/lib/storage/store.ts";
import { go } from "@/lib/platform/router.ts";
import { queueSortNew } from "@/lib/sync/sort-writes.ts";
import { queueInboxDrop, queueSort } from "@/lib/sync/writes.ts";
import { landedPath } from "@/lib/sync/landed-paths.ts";
import { saveFlow, type DoneToast } from "./save-flow.ts";
import { copy } from "@/content/index.ts";
import { filedToast } from "./sort-open.ts";

function bringBack(item: StoredNote) {
  return () => putNotes([item]);
}

function deletedText(item: StoredNote): string {
  return copy.toast.changeDropped(clip(inboxText(item)));
}

export async function openInboxItem(item: StoredNote, start?: InboxStep): Promise<void> {
  const into = referenceHome(await allNotes(), inboxText(item))?.path;
  const r = await inboxSheet(item, start, { into, when: knownDay(item) });
  if (!r) return;
  if (r.kind === "open") {
    go(noteHref(item.path));
    return;
  }
  if (r.kind === "sort") {
    const into = await getNote(r.into);
    const text = captureText(item.body);
    const target = into ?? { path: r.into, title: r.into.slice(r.into.lastIndexOf("/") + 1, -3) };
    await saveFlow(
      () => queueSort(item.path, r.into, r.when, r.done ? (r.happened ?? "") : undefined),
      filedToast(target, text, r.when),
      true,
    );
    return;
  }
  await saveFlow(() => queueInboxDrop(item.path), deletedText(item), true, bringBack(item));
}

export function archiveInboxItem(
  item: StoredNote,
  collapse: () => Promise<void>,
): Promise<boolean> {
  return saveFlow(
    async () => {
      await collapse();
      return queueInboxDrop(item.path);
    },
    { message: deletedText(item), tone: "deleted" },
    true,
    bringBack(item),
  );
}

export function deleteCapture(item: StoredNote): Promise<boolean> {
  return saveFlow(() => queueInboxDrop(item.path), deletedText(item), true, bringBack(item));
}

export function sortedIntoPick(
  item: StoredNote,
  notes: StoredNote[],
  pick: SubjectPick,
  when?: string,
): Promise<boolean> {
  if ("note" in pick) return sortedInto(item, pick.note, when);
  const same = sameSubject(notes, pick.type, pick.name);
  if (same) return sortedInto(item, same, when);
  const text = captureText(item.body);
  return saveFlow(
    () => queueSortNew(item.path, pick.type, pick.name, when ?? "someday"),
    (written) => Promise.resolve(newSubjectToast(written.id, pick.name, text, when)),
    true,
  );
}

function newSubjectToast(itemId: string, name: string, text: string, when?: string): DoneToast {
  const path = landedPath(itemId);
  return path
    ? filedToast({ path, title: name }, text, when)
    : { message: copy.sort.addedTo(name) };
}

export function sortedInto(item: StoredNote, into: StoredNote, when?: string): Promise<boolean> {
  return saveFlow(
    () => queueSort(item.path, into.path, when ?? "someday"),
    filedToast(into, captureText(item.body)),
    true,
  );
}

export function sameSubject(
  notes: StoredNote[],
  type: string,
  name: string,
): StoredNote | undefined {
  const title = fold(name);
  return notes.find((n) => n.type === type && fold(n.title) === title);
}
