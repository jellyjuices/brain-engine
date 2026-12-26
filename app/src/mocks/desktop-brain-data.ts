import { copy } from "@/content/index.ts";
import { sentence, str } from "@/lib/notes/facts.ts";
import { archiveRows, folderRows } from "@/lib/notes/folders.ts";
import { longDate, type StoredNote } from "@/lib/notes/model.ts";
import {
  BRAIN_WORDS,
  FIRST_FOLDERS,
  OTHER_FOLDERS,
  type BrainItem,
  type BrainSample,
  type BrainView,
  type Win,
} from "./brain-tab-data.ts";
import { DESKTOP_WORDS } from "./desktop-words.ts";

export interface FolderItem extends BrainItem {
  path: string;
  type?: string;
}

const VIEWS: readonly string[] = [
  ...FIRST_FOLDERS,
  ...OTHER_FOLDERS,
  "decisions",
  "wins",
  "archive",
];

export function isBrainView(name: string): name is BrainView {
  return VIEWS.includes(name);
}

export function viewOfNote(path: string): string {
  const folder = path.split("/")[0] ?? "";
  return folder === ".archive" ? "archive" : folder;
}

function decisionDay(decided: string, decideBy: string): string {
  if (decided) return `${BRAIN_WORDS.decided} ${longDate(decided)}`;
  return decideBy ? DESKTOP_WORDS.decideBy(longDate(decideBy)) : copy.common.noDate;
}

function decisionWords({ area, meta }: StoredNote): string {
  return [area && sentence(area), decisionDay(str(meta.decided), str(meta.decide_by))]
    .filter(Boolean)
    .join(" · ");
}

function isOpen(note: StoredNote): boolean {
  return note.meta.status === "open";
}

function decisions(notes: StoredNote[], open: boolean): FolderItem[] {
  return notes
    .filter((note) => note.path.startsWith("decisions/") && isOpen(note) === open)
    .map((note) => ({ path: note.path, title: note.title, sub: decisionWords(note) }));
}

function dayOf(notes: StoredNote[], path: string): string {
  const day = str(notes.find((note) => note.path === path)?.meta.date);
  return day && longDate(day);
}

export function itemsIn(notes: StoredNote[], view: BrainView): FolderItem[] {
  if (view === "decisions") return decisions(notes, true);
  const rows = view === "archive" ? archiveRows(notes) : folderRows(notes, view);
  return rows.map(({ path, type, title, description, open }) => ({
    path,
    type,
    title,
    sub: view === "journal" ? dayOf(notes, path) : description,
    open,
  }));
}

export function decidedIn(notes: StoredNote[]): FolderItem[] {
  return decisions(notes, false);
}

export function brainSampleOf(notes: StoredNote[], wins: Win[]): BrainSample {
  const folders: Partial<BrainSample["folders"]> = {};
  for (const folder of [...FIRST_FOLDERS, ...OTHER_FOLDERS, "decisions" as const])
    folders[folder] = itemsIn(notes, folder);
  return {
    folders: folders as BrainSample["folders"],
    decided: decidedIn(notes),
    archive: itemsIn(notes, "archive"),
    wins,
  };
}

export function hasNothing({ folders, decided, archive, wins }: BrainSample): boolean {
  return [...Object.values(folders), decided, archive, wins].every((items) => !items.length);
}
