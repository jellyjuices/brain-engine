import { closedLine, type OpenLine } from "@shared/line/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { queueCloseQuestion } from "@/lib/sync/line-writes.ts";
import { deleteFiledLine } from "./line-flow.ts";
import { saveFlow } from "./save-flow.ts";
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
    copy.line.markedDone,
    true,
    () => putNotes([before]),
  );
}

export async function openQuestionMenu(path: string, question: OpenLine): Promise<void> {
  const picked = await openQuestionSheet(question.text);
  if (picked === "done") {
    await closeOpenQuestion(path, question.line);
  } else if (picked === "delete") {
    await deleteFiledLine(path, question.line);
  }
}
