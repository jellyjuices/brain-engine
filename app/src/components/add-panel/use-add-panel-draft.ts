import { useRef } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import { addDraftId, toRemote, type AddDraft } from "./add-draft.ts";
import { useRestoredDraft } from "./use-restored-draft.ts";

export function useAddPanelDraft(
  editing: boolean,
  mode: string,
  place: string | undefined,
  prefilled: boolean,
) {
  const typed = useRef(false);
  const id = editing ? addDraftId(mode, place, prefilled) : null;
  const restored = useRestoredDraft(id, prefilled, typed);
  const draft = useDraft<AddDraft>(id ?? "add", () => {}, toRemote);

  return {
    restored,
    keep(kept: AddDraft | null) {
      if (!id) return;
      typed.current = kept !== null;
      if (kept) draft.keep(kept);
      else draft.drop();
    },
    saved() {
      if (id && (typed.current || restored)) draft.drop();
    },
    closed() {
      typed.current = false;
    },
  };
}
