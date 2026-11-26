interface JournalFacts {
  path: string;
  type?: string;
  sorted?: unknown;
}

export function waitsForSort(note: JournalFacts): boolean {
  return note.type === "Journal" && note.path.startsWith("journal/") && note.sorted === false;
}
