import { useEffect, useRef } from "react";
import { knownInLine } from "@/lib/notes/known-in-line.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";

interface KnownRow {
  when?: string;
  note?: StoredNote;
  skipMenu: boolean;
  auto: boolean;
}

export function useKnownRow(
  row: { path: string; text: string } | undefined,
  notes: StoredNote[],
  index: number,
  menu: boolean,
  hasTarget: boolean,
  onAuto: (note: StoredNote, when: string) => void,
): KnownRow {
  const known = row ? knownInLine(notes, row.text, row.path, todayIso()) : {};
  const note = known.into ? notes.find((n) => n.path === known.into) : undefined;
  const skipMenu = menu && !!note;
  const auto = skipMenu && !!known.when && !hasTarget;
  const handled = useRef(-1);
  useEffect(() => {
    if (!auto || !note || !known.when || handled.current === index) return;
    handled.current = index;
    onAuto(note, known.when);
  });
  return { when: known.when, note, skipMenu, auto };
}
