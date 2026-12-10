import { useEffect, useRef, useState } from "react";
import type { Group } from "@shared/groups/index.ts";
import { freshDraft, type CheckDraft } from "@/lib/notes/found-check.ts";
import { readCheckDraft, storeCheckDraft } from "@/lib/storage/check-drafts.ts";

export function useCheckDraft(group: Group) {
  const { id: groupId, run } = group;
  const [draft, setDraft] = useState(() => freshDraft(run, group.items));
  const touched = useRef(false);
  useEffect(() => {
    let live = true;
    void readCheckDraft(groupId, run).then((saved) => {
      if (live && saved && !touched.current) setDraft(saved);
    });
    return () => {
      live = false;
    };
  }, [groupId, run]);
  function change(next: CheckDraft) {
    touched.current = true;
    setDraft(next);
    void storeCheckDraft(groupId, next);
  }
  return [draft, change] as const;
}
