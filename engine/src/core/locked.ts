import { lockCheck } from "../../shared/locked/index.ts";
import { type Note, titleOf } from "./notes.ts";
import { readPrivacy } from "./privacy.ts";

export function lockedCheck(words = readPrivacy().words): (note: Note) => boolean {
  const isLocked = lockCheck(words);
  return (note) => isLocked({ title: titleOf(note), body: note.body });
}
