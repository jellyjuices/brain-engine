interface Line {
  path: string;
  what: string;
}

export function sayResult(result: { changes: Line[]; kept: Line[]; wrote: boolean }, write: boolean, say: (s: string) => void): void {
  for (const { path, what } of [...result.changes, ...result.kept]) say(`${path}: ${what}`);
  if (result.changes.length && !write) say("Dry run. Add --write to apply.");
  if (result.wrote) say("Done. One undo takes all of it back.");
}
