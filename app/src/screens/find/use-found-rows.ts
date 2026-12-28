import { useState } from "react";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { RemoteSearch } from "@/lib/notes/server-search.ts";
import type { FoundNote } from "@/lib/search/found-notes.ts";
import { findCard } from "./find-results.tsx";
import { useDeviceFind } from "./use-device-find.ts";

function withSubject(
  q: string,
  notes: StoredNote[],
  remote: RemoteSearch | null,
  others: FoundNote[],
): FoundNote[] {
  const subject = findCard(q, notes, remote)?.subject;
  if (!subject) return others;
  const { path, title, type, description: sub } = subject;
  return [{ path, title, type, sub }, ...others.filter((note) => note.path !== path)];
}

export function useFoundRows(q: string, notes: StoredNote[], remote: RemoteSearch | null) {
  const found = useDeviceFind(q, notes);
  const fresh = found ? withSubject(q, notes, remote, found.notes) : undefined;
  const [last, setLast] = useState<{ of: typeof found; rows: FoundNote[] }>();
  if (found && fresh && last?.of !== found) setLast({ of: found, rows: fresh });
  return { fresh, shown: q ? (fresh ?? last?.rows) : undefined };
}
