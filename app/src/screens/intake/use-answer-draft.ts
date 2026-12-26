import { useEffect, useRef, useState } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";

export function useAnswerDraft(draftId: string | undefined) {
  const [loaded, setLoaded] = useState<{ id: string; text: string } | null>(null);
  const typed = useRef<string | null>(null);
  const draft = useDraft<string>(draftId ?? "", store);

  useEffect(() => {
    if (!draftId) return;
    let live = true;
    void readDraft<string>(draftId).then(
      (kept) => live && setLoaded({ id: draftId, text: kept ?? "" }),
    );
    return () => {
      live = false;
    };
  }, [draftId]);

  function store() {
    if (draftId && typed.current !== null) void storeDraft(draftId, typed.current || null);
  }

  return {
    answer: loaded && loaded.id === draftId ? loaded.text : null,
    type(text: string) {
      if (!draftId) return;
      typed.current = text;
      setLoaded({ id: draftId, text });
      draft.keep(text);
    },
    leave() {
      store();
      typed.current = null;
    },
    forget() {
      typed.current = null;
      draft.drop();
    },
  };
}
