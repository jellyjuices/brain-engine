import { answerOpenQuestion } from "../../intake/open-questions.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text } from "../server-context.ts";

export function answerQuestionRoute(c: Ctx) {
  const note = safeNotePath(text(c.body.path, "path")!, true);
  existingNote(c.root, note);
  const question = text(c.body.question, "question")!;
  const answer = text(c.body.answer, "answer", false);
  return asUserError(() => afterWrite(c.root, () => answerOpenQuestion(c.root, { note, question, answer })));
}
