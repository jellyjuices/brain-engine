import { fold } from "@shared/search/index.ts";
import { pickSortSubject } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { sortSheet } from "@/components/sort-sheet/sort-sheet.tsx";
import { clip, inboxText } from "@/lib/notes/capture.ts";
import { bestHome } from "@/lib/notes/home-guess.ts";
import { inboxSheet, type InboxStep } from "@/components/inbox-sheet/inbox-sheet.tsx";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { go } from "@/lib/platform/router.ts";
import { queueSortNew } from "@/lib/sync/sort-writes.ts";
import { queueInboxDrop, queueSort } from "@/lib/sync/writes.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

function bringBack(item: StoredNote) {
  return () => putNotes([item]);
}

function deletedText(item: StoredNote): string {
  return copy.toast.changeDropped(clip(inboxText(item)));
}

async function sortedText(path: string): Promise<string> {
  const into = await getNote(path);
  return copy.sort.addedTo(into?.title ?? path.slice(path.lastIndexOf("/") + 1, -3));
}

export async function openInboxItem(item: StoredNote, start?: InboxStep): Promise<void> {
  const r = await inboxSheet(item, start);
  if (!r) return;
  if (r.kind === "open") {
    go(noteHref(item.path));
    return;
  }
  if (r.kind === "sort")
    await saveFlow(
      () => queueSort(item.path, r.into, r.when),
      () => sortedText(r.into),
      true,
    );
  else await saveFlow(() => queueInboxDrop(item.path), deletedText(item), true, bringBack(item));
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

export async function sortCapture(
  item: StoredNote,
  notes: StoredNote[],
  serverInto?: string,
): Promise<void> {
  const text = inboxText(item);
  const guess = bestHome(notes, text, serverInto);
  const choice = await sortSheet(text, guess);
  if (!choice) return;
  if (choice === "open") {
    go(noteHref(item.path));
    return;
  }
  if (choice === "archive") {
    await saveFlow(() => queueInboxDrop(item.path), deletedText(item), true, bringBack(item));
    return;
  }
  const pick =
    choice === "guess" && guess ? { note: guess } : await pickSortSubject(copy.sort.pickSubject);
  if (!pick) return;
  if ("note" in pick) {
    await sortedInto(item, pick.note);
    return;
  }
  const same = sameSubject(notes, pick.type, pick.name);
  if (same) {
    await sortedInto(item, same);
    return;
  }
  await saveFlow(
    () => queueSortNew(item.path, pick.type, pick.name, "someday"),
    copy.sort.addedTo(pick.name),
    true,
  );
}

function sortedInto(item: StoredNote, into: StoredNote): Promise<boolean> {
  return saveFlow(
    () => queueSort(item.path, into.path, "someday"),
    copy.sort.addedTo(into.title),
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
