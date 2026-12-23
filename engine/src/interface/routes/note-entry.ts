import { addNoteEntry } from "../../capture/note-entry.ts";
import { alreadyFiled, phoneMark } from "../../capture/pull.ts";
import { typeOf } from "../../core/notes.ts";
import { isSubject } from "../../reports/card.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, type Ctx, dayAndText, existingNote, safeNotePath, text } from "../server-context.ts";

export function addNoteEntryRoute(c: Ctx) {
  const path = safeNotePath(text(c.body.path, "path")!, true);
  const { date, text: body } = dayAndText(c.body, "A note");
  const note = existingNote(c.root, path);
  if (!isSubject(note) && typeOf(note) !== "Goal") throw new HttpError(400, "A note goes into a person, a subject or a goal.");
  const clientId = text(c.body.client_id, "client_id", false);
  const closes = text(c.body.closes, "closes", false);
  if (clientId && alreadyFiled(c.root, clientId)) return { path, created: false };
  afterWrite(c.root, () => addNoteEntry(c.root, path, body, date, clientId ? phoneMark(clientId) : undefined, closes));
  return { path, created: true };
}
