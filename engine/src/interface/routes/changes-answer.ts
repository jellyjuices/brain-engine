import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_LINES, type AskedLine } from "../../helper/answer.ts";
import { buildChanges } from "../../../shared/ask/changes.ts";
import { cardScope } from "../../reports/card.ts";
import { cardHistory } from "../../../shared/card/index.ts";
import { loadAll } from "../../core/files.ts";
import { HttpError } from "../server-auth.ts";
import { type Ctx, text } from "../server-context.ts";
import { beginAnswer, needHelper } from "./ask-answer.ts";

export function startChangesAnswer(c: Ctx): { id: string } {
  needHelper();
  const path = text(c.body.path, "path")!;
  const notes = loadAll(c.root);
  const n = notes.find((x) => x.path === path);
  if (!n) throw new HttpError(404, `No note at ${path}.`);
  const changes = buildChanges(cardHistory(cardScope(c.root, notes, n).read));
  const lines: AskedLine[] = [];
  for (const change of changes.lines) {
    const content = readFileSync(join(c.root, change.path), "utf8").split("\n");
    const lineNum = content.findIndex((line) => line.includes(change.text)) + 1;
    if (lineNum > 0) {
      lines.push({ path: change.path, line: lineNum });
    }
  }
  lines.length = Math.min(lines.length, MAX_LINES);
  if (!lines.length) throw new HttpError(400, "This subject has no dated lines yet.");
  const question = "How did this subject change over time? Answer from the oldest line to the newest.";
  return beginAnswer(c.root, question, lines);
}
