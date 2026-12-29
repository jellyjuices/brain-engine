import { existsSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { wordCheck } from "../../shared/locked/index.ts";
import { HttpError } from "../interface/server-auth.ts";
import { type AiView, inAiView, seeingAll } from "./ai-view.ts";
import { notePaths, readNote } from "./files.ts";
import { lockedCheck, lockedNotes } from "./locked.ts";
import { goneLocked } from "./locked-gone.ts";
import { lockedLinks } from "./locked-links.ts";
import type { Note } from "./notes.ts";
import { readPrivacy } from "./privacy.ts";

function viewOf(root: string): AiView {
  const { words } = readPrivacy();
  const locked = lockedNotes(root, words);
  const hidden = new Set(locked.keys());
  const written = new Set<string>();
  const isLocked = lockedCheck(words);
  const cut = new Map([...goneLocked(root, words).map((path) => [path, path] as const), ...locked]);
  const links = lockedLinks(cut, words.join("\n"), (hide) =>
    seeingAll(() => {
      for (const path of notePaths(root)) hide(path, readFileSync(join(root, path), "utf8"));
    }),
  );
  const hides = (note: Note) => hidden.has(note.path) || (!written.has(note.path) && isLocked(note));

  function toWrite(fullPath: string, text: string): string {
    const path = relative(root, fullPath).split(sep).join("/");
    const isThere = words.length > 0 && path.endsWith(".md") && !path.startsWith("sources/") && existsSync(fullPath);
    if (isThere && hides(seeingAll(() => readNote(root, path)))) throw new HttpError(404, `No note at ${path}.`);
    const full = links.restore(path, text);
    written.add(path);
    return full;
  }

  return { root, hidden, hasWords: words.length > 0, hasCuts: cut.size > 0, hides,holdsWord: wordCheck(words), toWrite, ...links };
}

export const withoutLocked = <T>(root: string, fn: () => T): T => inAiView(viewOf(root), fn);
