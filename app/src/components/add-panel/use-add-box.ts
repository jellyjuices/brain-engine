import { useState, type RefObject } from "react";
import type { AddDraft } from "./add-draft.ts";
import { useAddDraft, useDraftText } from "./use-add-draft.ts";
import { useAddText, type AddKind } from "./use-add-text.ts";

export function useAddBox(
  box: RefObject<HTMLDivElement | null>,
  kind: AddKind,
  initial: string | undefined,
  onSubmit: () => void,
  restored: AddDraft | null,
  onDraft: (draft: AddDraft | null) => void,
) {
  const kept = useDraftText(restored);
  const [goal, setGoal] = useState(restored?.goal ?? null);
  const words = useAddText(
    box,
    kind,
    restored?.text ?? initial,
    onSubmit,
    restored?.tags,
    kept.onChange,
  );
  useAddDraft({ ...words, goal }, kept.markdown, restored, onDraft);
  return { ...words, goal, setGoal };
}
