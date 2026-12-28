import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { chunkNote } from "../../../shared/search/index.ts";
import { type AiView, aiView } from "../ai-view.ts";
import { notePaths, readNote } from "../files.ts";
import { tagWords } from "../notes.ts";
import { clearEntries, syncEntries } from "./entries.ts";

interface CutNote {
  path: string;
  shown: string;
}

function cutNotes({ root, hide }: AiView): CutNote[] {
  return notePaths(root).flatMap((path) => {
    const text = readFileSync(join(root, path), "utf8");
    const shown = hide(path, text);
    return shown === text ? [] : { path, shown };
  });
}

function cutIndex(db: DatabaseSync, view: AiView): void {
  const cut = cutNotes(view);
  clearEntries(db, [...view.hidden, ...cut.map(({ path }) => path)]);
  for (const { path, shown } of cut) syncEntries(db, path, chunkNote(path, shown), tagWords(readNote(view.root, path)));
}

export function inShownIndex<T>(db: DatabaseSync, read: () => T): T {
  const view = aiView();
  if (!view?.hidden.size) return read();
  db.exec("BEGIN");
  try {
    cutIndex(db, view);
    return read();
  } finally {
    db.exec("ROLLBACK");
  }
}
