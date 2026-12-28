import { noteItems } from "@/components/picker-sheet/picker-sheet.tsx";
import { sortRunSheet, type SortRunRow } from "@/components/sort-sheet/sort-run.tsx";
import { inboxItems, inboxText, knownDay } from "@/lib/notes/capture.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { sortQueue } from "@/lib/notes/sort-queue.ts";
import { SUBJECT_TYPES } from "@/lib/notes/types.ts";
import { go } from "@/lib/platform/router.ts";
import { allNotes } from "@/lib/storage/store.ts";
import { deleteCapture, sortedInto, sortedIntoPick } from "./inbox-flow.ts";

export async function sortInbox(
  start: StoredNote,
  notes: StoredNote[],
  serverGuesses: ReadonlyMap<string, string>,
): Promise<void> {
  const captures = sortQueue(inboxItems(notes), start.path);
  const byPath = new Map(captures.map((n) => [n.path, n]));
  const rows: SortRunRow[] = captures.map((n) => ({
    path: n.path,
    text: inboxText(n),
    day: knownDay(n),
    serverInto: serverGuesses.get(n.path),
  }));
  const subjects = await noteItems((n) => SUBJECT_TYPES.includes(n.type ?? ""));
  let picks: Promise<void> = Promise.resolve();
  await sortRunSheet(rows, notes, subjects, {
    sortToGuess: (row, guess, when) => {
      const item = byPath.get(row.path);
      if (item) void sortedInto(item, guess, when);
    },
    pick: (row, pick, when) => {
      const item = byPath.get(row.path);
      if (item)
        picks = picks.then(async () => {
          await sortedIntoPick(item, await allNotes(), pick, when);
        });
    },
    remove: (row) => {
      const item = byPath.get(row.path);
      if (item) void deleteCapture(item);
    },
    details: (row) => go(noteHref(row.path)),
  });
}
