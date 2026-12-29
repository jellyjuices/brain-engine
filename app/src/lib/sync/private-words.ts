import { chunkNote } from "@shared/search/index.ts";
import { hasKey } from "@/lib/lock/vault.ts";
import { isLocked, privateWords, setPrivateWords } from "@/lib/notes/locks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { noteSource } from "@/lib/search/note-source.ts";
import { META } from "@/lib/storage/keys.ts";
import { allNotes, announceNotes, getMeta, setMeta } from "@/lib/storage/store.ts";
import { deleteVectors } from "@/lib/storage/vectors.ts";

export async function loadPrivateWords(): Promise<void> {
  if (privateWords()) return;
  const kept = await getMeta<string[]>(META.privateWords);
  if (kept && !privateWords()) setPrivateWords(kept);
}

export async function dropLockedVectors(notes: readonly StoredNote[]): Promise<void> {
  const entries = notes
    .filter(isLocked)
    .flatMap((note) => chunkNote(note.path, noteSource(note)).map(({ id }) => id));
  if (entries.length) await deleteVectors(entries);
}

export async function keepPrivateWords(words: string[]): Promise<void> {
  if (!hasKey() || !setPrivateWords(words)) return;
  announceNotes();
  await setMeta(META.privateWords, words);
  await dropLockedVectors(await allNotes());
}
