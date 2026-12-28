import { requestAdd } from "@/components/add-panel/add-request.ts";
import { lineOptionsSheet } from "@/components/line-options-sheet/line-options-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { lineParts, lineTitle, withLineWords } from "@/lib/notes/timeline.ts";
import { allNotes, getNote, putNotes } from "@/lib/storage/store.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";
import { noteToEdit, queueEdit } from "@/lib/sync/edit-send.ts";
import { saveNote } from "./create-flow.ts";
import { deleteDatedLine } from "./line-flow.ts";
import { saveFlow } from "./save-flow.ts";

export function addToTimeline(subject: StoredNote) {
  function save(text: string, picked: string | null) {
    const today = todayIso();
    const date = picked ?? today;
    const place = date === today ? copy.ask.todayAnd(subject.title) : subject.title;
    return saveNote(text, subject, date, place);
  }
  requestAdd({ note: { about: subject, save } });
}

async function saveLine(line: ChangeLine, text: string, date: string): Promise<boolean> {
  const notes = await allNotes();
  const names = notes.map((n) => n.title).filter((title) => text.includes(`@${title}`));
  const words = namesAsLinks(text, line.path, names, notes);
  const before = await noteToEdit(line.path);
  const body = before && withLineWords(before.body, line, words, date);
  if (!before || body === undefined) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  if (body === before.body) return true;
  return saveFlow(
    async () => {
      await putNotes([{ ...before, body }]);
      return queueEdit(before.path, body, before.hash, before.tags);
    },
    copy.toast.changeToast.edit,
    false,
    () => putNotes([before]),
  );
}

async function editLine(line: ChangeLine) {
  const about = await getNote(line.path);
  if (!about) return;
  const { text } = linksAsNames(lineParts(line.text).words, line.path, await allNotes());
  requestAdd({
    text,
    note: { about, save: (words, date) => saveLine(line, words, date ?? line.date) },
  });
}

export async function openLineOptions(line: ChangeLine): Promise<void> {
  const option = await lineOptionsSheet(lineTitle(line.text));
  if (option === "edit") await editLine(line);
  if (option === "delete") await deleteDatedLine(line);
}
