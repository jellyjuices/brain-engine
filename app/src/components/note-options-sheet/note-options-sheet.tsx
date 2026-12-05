import { useState } from "react";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { NoteOptionsMenu } from "./note-options-menu.tsx";
import { NoteTagsStep } from "./note-tags-step.tsx";

export type NoteOptionsResult =
  { kind: "edit" } | { kind: "add" } | { kind: "delete" } | { kind: "tags"; picked: string[] };

export interface NoteOptionsSheetProps {
  note: StoredNote;
  finish: Finish<NoteOptionsResult>;
}

export function NoteOptionsSheet({ note, finish }: NoteOptionsSheetProps) {
  const [step, setStep] = useState<"menu" | "tags">("menu");
  if (step === "tags")
    return <NoteTagsStep note={note} finish={finish} back={() => setStep("menu")} />;
  return <NoteOptionsMenu note={note} finish={finish} showTags={() => setStep("tags")} />;
}

export function noteOptionsSheet(note: StoredNote): Promise<NoteOptionsResult | null> {
  return openSheet<NoteOptionsResult>(note.title, (finish) => (
    <NoteOptionsSheet note={note} finish={finish} />
  ));
}
