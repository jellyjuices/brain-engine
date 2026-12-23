import { posix } from "node:path";
import { readNote } from "./files.ts";
import { DIRS, folderOf, titleOf, typeOf, type Note } from "./notes.ts";

export const isGoal = (n: Note) => typeOf(n) === "Goal" && n.path.startsWith("goals/");

export const isGoalOrArchived = (n: Note) => isGoal(n) || (typeOf(n) === "Goal" && folderOf(n) === DIRS.archive);

export function goalAt(root: string, path: string): Note {
  const note = readNote(root, path);
  if (typeOf(note) !== "Goal") throw new Error(`${path} is not a goal.`);
  return note;
}

export const goalLink = (from: string, goal: Note) => `[${titleOf(goal).replace(/[[\]]/g, "")}](${posix.relative(posix.dirname(from), goal.path)})`;
