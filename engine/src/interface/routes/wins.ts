import { isDay } from "../../../shared/todos/index.ts";
import { GENERAL } from "../../capture/picked.ts";
import { alreadyFiled, phoneMark } from "../../capture/pull.ts";
import { addWin } from "../../capture/win.ts";
import { today } from "../../core/notes.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, type Ctx, dayAndText, existingNote, text } from "../server-context.ts";

export function addWinRoute(c: Ctx) {
  const { date, text: words } = dayAndText({ ...c.body, date: c.body.date ?? today() }, "A win");
  if (!isDay(date)) throw new HttpError(400, `"date" must look like 2026-11-05.`);
  const clientId = text(c.body.client_id, "client_id")!;
  if (alreadyFiled(c.root, clientId)) return { path: GENERAL, created: false };
  const general = existingNote(c.root, GENERAL);
  afterWrite(c.root, () => addWin(c.root, general, words, date, phoneMark(clientId)));
  return { path: GENERAL, created: true };
}
