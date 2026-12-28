import { needsCare } from "@shared/care/index.ts";
import { closedLine, type OpenLine } from "@shared/line/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { type StoredNote, todayIso } from "@/lib/notes/model.ts";
import { withAnswer } from "@/lib/notes/note-entry.ts";
import { isSubject } from "@/lib/notes/subject-card.ts";
import { careOn, showCare } from "@/lib/platform/care.ts";
import { go, routeSnapshot } from "@/lib/platform/router.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { queueCloseQuestion } from "@/lib/sync/line-writes.ts";
import { queueNoteEntry } from "@/lib/sync/writes.ts";
import { deleteFiledLine } from "@/lib/flows/todos/line-flow.ts";
import { saveFlow, saveOutcome } from "@/lib/flows/save/save-flow.ts";
import { copy } from "@/content/index.ts";
import { openQuestionSheet } from "@/components/open-question-sheet/open-question-sheet.tsx";

export async function closeOpenQuestion(path: string, line: string): Promise<boolean> {
  const note = await getNote(path);
  if (!note) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  const closed = closedLine(line, todayIso());
  if (!closed) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  const before = note;
  const lines = note.body.split("\n");
  const at = lines.indexOf(line);
  if (at === -1) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  lines[at] = closed;
  const after = { ...note, body: lines.join("\n") };
  await putNotes([after]);
  return saveFlow(
    async () => {
      try {
        return await queueCloseQuestion(path, line);
      } catch (error) {
        await putNotes([before]);
        throw error;
      }
    },
    copy.common.done,
    true,
    () => putNotes([before]),
  );
}

export async function answerOpenQuestion(
  path: string,
  line: string,
  answer: string,
  { onSaved, onUndone }: { onSaved: () => void; onUndone: () => void },
): Promise<void> {
  const before = await getNote(path);
  if (!before) {
    toast(copy.toast.failed, { tone: "error" });
    return;
  }
  const from = routeSnapshot().key;
  const text = answer.trim();
  const date = todayIso();
  function restore() {
    return putNotes([before!]);
  }
  await putNotes([{ ...before, body: withAnswer(before.body, text, date, line) }]);
  const outcome = await saveOutcome(
    () => queueNoteEntry({ path, text, date, closes: line }),
    copy.sort.addedTo(before.title),
    true,
    () => restore().then(onUndone),
  );
  if (outcome === "saved") onSaved();
  else await restore();
  if (outcome !== "failed" && needsCare(text) && careOn())
    showCare(outcome === "saved" && routeSnapshot().key === from);
}

export async function openQuestionMenu(note: StoredNote, question: OpenLine): Promise<void> {
  const { path } = note;
  const canAnswer = isSubject(note) || note.type === "Goal";
  const picked = await openQuestionSheet(question.text, canAnswer);
  if (picked === "answer") {
    go(`/intake?${new URLSearchParams({ about: path, line: question.line })}`);
  } else if (picked === "done") {
    await closeOpenQuestion(path, question.line);
  } else if (picked === "delete") {
    await deleteFiledLine(path, question.line);
  }
}
