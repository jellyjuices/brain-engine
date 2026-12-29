import { join } from "node:path";
import { writeAtomic } from "../src/core/files.ts";
import { changeFiles } from "../src/core/log.ts";

interface Line {
  path: string;
  what: string;
}

export function sayResult(result: { changes: Line[]; kept: Line[]; wrote: boolean }, write: boolean, say: (s: string) => void): void {
  for (const { path, what } of [...result.changes, ...result.kept]) say(`${path}: ${what}`);
  if (result.changes.length && !write) say("Dry run. Add --write to apply.");
  if (result.wrote) say("Done. One undo takes all of it back.");
}

interface Planned {
  path: string;
  text?: string;
}

const hasText = <E extends Planned>(edit: E): edit is E & { text: string } => edit.text !== undefined;

export function applyEdits<E extends Planned>(root: string, name: string, edits: E[], write?: boolean) {
  const ready = edits.filter(hasText);
  const kept = edits.filter((edit) => !hasText(edit));
  if (!write || !ready.length) return { ready, kept, wrote: false };
  changeFiles(root, ready.map((edit) => edit.path), `migrate ${name} (${ready.length} files)`, () => {
    for (const { path, text } of ready) writeAtomic(join(root, path), text);
  });
  return { ready, kept, wrote: true };
}
