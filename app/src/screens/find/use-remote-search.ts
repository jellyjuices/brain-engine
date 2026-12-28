import { useEffect, useState } from "react";
import type { StoredNote } from "@/lib/notes/model.ts";
import {
  fromAsk,
  fromServerSearch,
  type AskLine,
  type RemoteSearch,
} from "@/lib/notes/server-search.ts";
import { isTagSearch } from "@/lib/notes/tag-find.ts";
import { api } from "@/lib/sync/api.ts";
import { readQuestion } from "@shared/ask/question.ts";

const ASK_DELAY = 250;

export interface AskedLines {
  q: string;
  lines: AskLine[];
}

export function useRemoteSearch(q: string, notes: StoredNote[] | null) {
  const [remote, setRemote] = useState<RemoteSearch | null>(null);
  const [asked, setAsked] = useState<AskedLines | null>(null);

  useEffect(() => {
    setRemote(null);
  }, [notes]);

  useEffect(() => {
    if (q.length < 2 || isTagSearch(q)) return;
    let alive = true;
    const timer = setTimeout(() => {
      const asks = readQuestion(q).isQuestion;
      const read = asks ? fromAsk : fromServerSearch;
      void api(`/api/${asks ? "ask" : "card"}?q=${encodeURIComponent(q)}`).then((res) => {
        if (!alive || !res.ok) return;
        const found = read(q, res.data);
        setRemote(found);
        setAsked(found.lines ? { q, lines: found.lines } : null);
      });
    }, ASK_DELAY);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q]);

  return { remote, asked };
}
