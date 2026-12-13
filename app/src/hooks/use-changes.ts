import { useState, useEffect } from "react";
import { useNotes } from "./use-notes.ts";
import { loadChanges, type Changes } from "@/lib/sync/changes-api.ts";

export function useChanges(path: string | null): Changes | null | undefined {
  const notes = useNotes();
  const [data, setData] = useState<Changes | null | undefined>(undefined);

  useEffect(() => {
    if (path === null) {
      setData(undefined);
      return;
    }

    let cancelled = false;

    async function fetch() {
      if (path === null) return;
      const result = await loadChanges(path);
      if (!cancelled) {
        setData(result);
      }
    }

    fetch();

    return () => {
      cancelled = true;
    };
  }, [path, notes]);

  return data;
}
