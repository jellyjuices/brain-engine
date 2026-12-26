import { lstat, readdir } from "node:fs/promises";
import { extname, join } from "node:path";

export interface Storage {
  recordings: number;
  files: number;
  notes: number;
}

const KEEP_MS = 60_000;
const NOT_COUNTED = new Set([".git", ".config"]);
const AUDIO = new Set([".webm", ".m4a", ".ogg"]);
const TALK_FOLDERS = ["journal/", "sources/"];
const GONE = new Set(["ENOENT", "ENOTDIR"]);

async function unlessGone<T>(read: Promise<T>, empty: T): Promise<T> {
  try {
    return await read;
  } catch (err) {
    if (GONE.has((err as NodeJS.ErrnoException).code ?? "")) return empty;
    throw err;
  }
}

function partOf(path: string): keyof Storage {
  const type = extname(path).toLowerCase();
  if (type === ".md") return "notes";
  return AUDIO.has(type) && TALK_FOLDERS.some((folder) => path.startsWith(folder)) ? "recordings" : "files";
}

async function addFolder(root: string, folder: string, sizes: Storage): Promise<void> {
  const entries = await unlessGone(readdir(join(root, folder), { withFileTypes: true }), []);
  for (const entry of entries) {
    const path = `${folder}${entry.name}`;
    if (NOT_COUNTED.has(path)) continue;
    if (entry.isDirectory()) await addFolder(root, `${path}/`, sizes);
    if (entry.isFile()) sizes[partOf(path)] += (await unlessGone<{ size: number }>(lstat(join(root, path)), { size: 0 })).size;
  }
}

async function countStorage(root: string): Promise<Storage> {
  const sizes: Storage = { recordings: 0, files: 0, notes: 0 };
  await addFolder(root, "", sizes);
  return sizes;
}

const kept = new Map<string, { at: number; sizes: Promise<Storage> }>();

export function storageOf(root: string): Promise<Storage> {
  const had = kept.get(root);
  if (had && Date.now() - had.at < KEEP_MS) return had.sizes;
  const sizes = countStorage(root);
  kept.set(root, { at: Date.now(), sizes });
  sizes.catch(() => kept.delete(root));
  return sizes;
}
