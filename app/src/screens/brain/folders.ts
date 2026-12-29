import { go } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";

export type Folder = keyof typeof copy.notes.folders;

export const FOLDERS = Object.keys(copy.notes.folders) as Folder[];

export const FIRST_FOLDERS: Folder[] = ["areas", "projects", "people", "events"];

export const OTHER_FOLDERS = FOLDERS.filter(
  (folder) => folder !== "decisions" && !FIRST_FOLDERS.includes(folder),
);

export const ADD_IN: Partial<Record<Folder, () => Promise<void>>> = {
  people: async () => go("/build/person"),
  places: async () => go("/build/place"),
  things: async () => go("/build/thing"),
  journal: async () => go("/journal"),
};

export function isFolder(name: string): name is Folder {
  return (FOLDERS as string[]).includes(name);
}

export type BrainView = Folder | "wins" | "archive";

export function isBrainView(name: string): name is BrainView {
  return name === "wins" || name === "archive" || isFolder(name);
}

export function folderOfNote(path: string): BrainView | undefined {
  const top = path.split("/")[0] ?? "";
  if (top === ".archive") return "archive";
  return isFolder(top) ? top : undefined;
}
