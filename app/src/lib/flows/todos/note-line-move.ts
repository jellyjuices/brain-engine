import { appendToSection, NOTES_HEADING } from "@shared/line/index.ts";
import type { SubjectPick } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { sameSubject } from "@/lib/flows/inbox/inbox-flow.ts";
import { saveFlow, type DoneToast } from "@/lib/flows/save/save-flow.ts";
import { filedLineSheet } from "@/components/filed-line-sheet/filed-line-sheet.tsx";
import { type FiledLine, withoutFiledLine } from "@/lib/notes/filed-line.ts";
import { deleteFiledLine } from "./line-flow.ts";
import { typeWord } from "@/lib/notes/kinds.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { allNotes, getNote, putNotes } from "@/lib/storage/store.ts";
import { landedPath } from "@/lib/sync/landed-paths.ts";
import { queueMoveLine, queueMoveLineNew } from "@/lib/sync/line-writes.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";

function shownAs(title: string, type: string, path: string | undefined, notes: StoredNote[]) {
  const twin = notes.some((one) => one.path !== path && one.title === title);
  return twin ? copy.line.sameName(title, typeWord(type) ?? type) : title;
}

function movedToast(into: StoredNote, notes: StoredNote[]): DoneToast {
  return {
    message: copy.line.moved(shownAs(into.title, into.type ?? "", into.path, notes)),
    href: noteHref(into.path),
  };
}

function newToast(item: OutboxItem, type: string, name: string, notes: StoredNote[]): DoneToast {
  const path = landedPath(item.id);
  const message = copy.line.moved(shownAs(name, type, path, notes));
  return path ? { message, href: noteHref(path) } : { message };
}

interface Plan {
  changed: StoredNote[];
  write: () => Promise<OutboxItem>;
  done: DoneToast | ((item: OutboxItem) => Promise<DoneToast>);
}

function planOf(path: string, line: string, pick: SubjectPick, notes: StoredNote[]): Plan {
  const into = "note" in pick ? pick.note : sameSubject(notes, pick.type, pick.name);
  if (into)
    return {
      changed: [{ ...into, body: appendToSection(into.body, NOTES_HEADING, line) }],
      write: () => queueMoveLine(path, line, into.path),
      done: movedToast(into, notes),
    };
  const { type, name } = pick as { type: string; name: string };
  return {
    changed: [],
    write: () => queueMoveLineNew(path, line, type, name),
    done: (item) => Promise.resolve(newToast(item, type, name, notes)),
  };
}

export async function openFiledLine(note: StoredNote, line: FiledLine, onEdit: () => void) {
  const choice = await filedLineSheet({ note, notes: await allNotes(), line });
  if (!choice) return;
  if (choice.kind === "edit") return onEdit();
  if (choice.kind === "delete") return void (await deleteFiledLine(note.path, line.line));
  await moveFiledLine(note.path, line.line, choice.pick);
}

async function moveFiledLine(path: string, line: string, pick: SubjectPick): Promise<boolean> {
  const before = await getNote(path);
  const body = before && withoutFiledLine(before.body, line);
  if (!before || body === undefined) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  const notes = await allNotes();
  const plan = planOf(path, line, pick, notes);
  const was = notes.filter((one) => plan.changed.some((c) => c.path === one.path));
  const kept = [before, ...was];
  function restore() {
    return putNotes(kept);
  }
  await putNotes([{ ...before, body }, ...plan.changed]);
  return saveFlow(
    async () => {
      try {
        return await plan.write();
      } catch (error) {
        await restore();
        throw error;
      }
    },
    plan.done,
    true,
    restore,
  );
}
