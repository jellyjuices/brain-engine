import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GOAL_STATES } from "../../shared/todos/index.ts";

interface ListDefault {
  path: string;
  key: string;
  was: string;
  now: string;
}

export interface Edit {
  path: string;
  what: string[];
  text?: string;
}

const LISTS: ListDefault[] = [
  { path: ".schema/types.yaml", key: "goal_status", was: "active, later, done", now: GOAL_STATES.join(", ") },
  { path: ".templates/goal.md", key: "areas", was: "general", now: "" },
];

const wordsOf = (list: string) =>
  list
    .split(",")
    .map((word) => word.trim())
    .join(", ");

function listEdit(root: string, { path, key, was, now }: ListDefault): Edit | undefined {
  const file = join(root, path);
  if (!existsSync(file)) return undefined;
  const text = readFileSync(file, "utf8");
  const line = new RegExp(`^${key}:[ \\t]*\\[([^\\]\\n]*)\\]`, "m").exec(text);
  const words = line && wordsOf(line[1] ?? "");
  if (words === now) return undefined;
  if (!line || words !== was) return { path, what: [`\`${key}\` stays, because it is your own`] };
  return { path, what: [`\`${key}\` becomes [${now}]`], text: text.replace(line[0], `${key}: [${now}]`) };
}

export const settingEdits = (root: string): Edit[] => LISTS.flatMap((list) => listEdit(root, list) ?? []);
