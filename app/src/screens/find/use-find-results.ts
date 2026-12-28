import { useKeptPath } from "@/hooks/use-kept-path.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { isTagSearch } from "@/lib/notes/tag-find.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { readQuestion } from "@shared/ask/question.ts";
import { findHref } from "./find-href.ts";
import { useFindQuery } from "./use-find-query.ts";
import { useFoundRows } from "./use-found-rows.ts";
import { useServerFind } from "./use-server-find.ts";

const NONE: StoredNote[] = [];

export function useFindResults(notes: StoredNote[] | null) {
  const { split } = useDesktopLayout();
  const { value, type, wanted } = useFindQuery();
  const q = value.trim();
  const remote = useServerFind(q, notes);
  const { isQuestion } = readQuestion(q);
  const isTag = isTagSearch(q);
  const { fresh, shown } = useFoundRows(q, notes ?? NONE, remote);
  const kept = useKeptPath(isTag || !q ? undefined : fresh, wanted ?? "", q);
  const first = isQuestion || isTag ? undefined : shown?.[0]?.path;
  const open = wanted === null ? first : kept || undefined;
  const hrefOf = split ? (path: string) => findHref(value, path) : undefined;
  const openPath = split ? open : undefined;
  return {
    value,
    type,
    q,
    remote,
    isQuestion,
    isTag,
    shown,
    open,
    hrefOf,
    openPath,
    picked: wanted !== null,
  };
}

export type FindResultsState = ReturnType<typeof useFindResults>;
