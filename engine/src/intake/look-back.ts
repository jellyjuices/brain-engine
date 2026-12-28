import { changeFiles } from "../core/log.ts";
import { today } from "../core/notes.ts";
import { type LensLine, needLensLine } from "./lens-lines.ts";
import { LENSES, lensPath } from "./lenses.ts";
import { type LookBackResult, markHard, markLooked } from "./look-back-state.ts";
import { recordLookBack } from "./session.ts";
import { setLookBackThreads } from "./threads.ts";

const lensPaths = () => LENSES.map((l) => lensPath(l.slug));

export function closeLookBack(root: string, line: LensLine, result: LookBackResult): void {
  markLooked(root, line, result, today());
  setLookBackThreads(root, line.id, result === "skipped" ? "parked" : "talked");
}

export function skipLookBack(root: string, id: string): LensLine {
  const line = needLensLine(root, id);
  changeFiles(root, lensPaths(), `intake: look back skipped: ${line.text}`, () => closeLookBack(root, line, "skipped"));
  recordLookBack(root, line.id);
  return line;
}

export function markHardLine(root: string, id: string): LensLine {
  const line = needLensLine(root, id);
  changeFiles(root, [lensPath(line.lens)], `intake: hard line marked: ${line.id}`, () => markHard(root, line));
  return line;
}
