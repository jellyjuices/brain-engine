import { answerCard, rank, type AnswerCard, type Entry, type Hit } from "@shared/search/index.ts";
import { isLocked } from "@/lib/notes/locks.ts";
import { foundNotes, type FoundNote } from "./found-notes.ts";
import { nearList, type VectorMap } from "./vectors.ts";
import type { WordIndex } from "./word-index.ts";

export interface DeviceFind {
  q: string;
  hits: Hit[];
  answer: AnswerCard | null;
  notes: FoundNote[];
}

function isShut(index: WordIndex, entry: Entry): boolean {
  const note = index.note(entry.subject);
  return !!note && isLocked(note);
}

function meaningList(
  index: WordIndex,
  words: readonly string[],
  vectors: VectorMap,
  queryVector: Int8Array | null,
): string[] | null {
  if (!vectors.size) return null;
  function isOpen(id: string) {
    const entry = index.entry(id);
    return !!entry && !isShut(index, entry);
  }
  const top = words.find(isOpen);
  const anchor = queryVector ?? vectors.get(top ?? "")?.vec;
  return anchor ? nearList(anchor, vectors, isOpen) : null;
}

export function findIn(
  index: WordIndex,
  q: string,
  vectors: VectorMap,
  queryVector: Int8Array | null,
): DeviceFind {
  const words = index.words(q);
  const meaning = meaningList(index, words, vectors, queryVector);
  const hits = rank(q, index.entries(), [words, meaning]);
  const open = hits.filter(({ entry }) => !isShut(index, entry));
  return { q, hits, answer: answerCard(open), notes: foundNotes(hits, index) };
}
