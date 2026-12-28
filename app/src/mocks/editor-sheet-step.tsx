import type { StoredNote } from "@/lib/notes/model.ts";
import { SAMPLE_NOTES } from "./editor-fields.ts";

export function sampleLinks(own: string): StoredNote[] {
  return SAMPLE_NOTES.filter((note) => note.title !== own);
}
