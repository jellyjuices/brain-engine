import { useEffect, useState, type RefObject } from "react";
import { readDraft } from "@/lib/storage/drafts.ts";
import { asAddDraft, type AddDraft } from "./add-draft.ts";

interface Read {
  id: string;
  draft: AddDraft | null;
}

export function useRestoredDraft(
  id: string | null,
  prefilled: boolean,
  typed: RefObject<boolean>,
): AddDraft | null {
  const [read, setRead] = useState<Read | null>(null);
  useEffect(() => {
    if (!id || prefilled) return;
    let current = true;
    void readDraft<Partial<AddDraft>>(id).then((kept) => {
      if (current) setRead({ id, draft: typed.current ? null : asAddDraft(kept) });
    });
    return () => {
      current = false;
      setRead(null);
    };
  }, [id, prefilled, typed]);
  return id && read?.id === id ? read.draft : null;
}
