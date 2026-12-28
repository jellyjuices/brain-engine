import { useEffect, useState } from "react";
import type { StoredNote } from "@/lib/notes/model.ts";
import { fromAsk, fromServerSearch, type RemoteSearch } from "@/lib/notes/server-search.ts";
import { isTagSearch } from "@/lib/notes/tag-find.ts";
import { api } from "@/lib/sync/api.ts";
import { readQuestion } from "@shared/ask/question.ts";

const ASK_DELAY = 250;

export function useServerFind(q: string, notes: StoredNote[] | null): RemoteSearch | null {
  const [remote, setRemote] = useState<RemoteSearch | null>(null);

  useEffect(() => {
    setRemote(null);
  }, [notes]);

  useEffect(() => {
    setRemote(null);
    if (q.length < 2 || isTagSearch(q)) return;
    let alive = true;
    const timer = setTimeout(() => {
      const asks = readQuestion(q).isQuestion;
      const read = asks ? fromAsk : fromServerSearch;
      void api(`/api/${asks ? "ask" : "card"}?q=${encodeURIComponent(q)}`).then((res) => {
        if (alive && res.ok) setRemote(read(q, res.data));
      });
    }, ASK_DELAY);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q]);

  return remote;
}
