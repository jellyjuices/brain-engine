import { useEffect, useRef } from "react";
import type { AddDraft } from "./add-draft.ts";

export function useDraftText(restored: AddDraft | null) {
  const markdown = useRef(restored?.text ?? "");
  return {
    markdown,
    onChange(next: string) {
      markdown.current = next;
    },
  };
}

export function useAddDraft(
  box: { text: string; tags: string[] },
  markdown: { current: string },
  restored: AddDraft | null,
  onDraft: (draft: AddDraft | null) => void,
) {
  const { text, tags } = box;
  const latest = useRef(onDraft);
  const first = useRef(true);
  const stored = useRef(restored !== null);

  useEffect(() => {
    latest.current = onDraft;
  });

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (text.trim()) {
      stored.current = true;
      latest.current({ text: markdown.current.trim(), tags });
    } else if (stored.current) {
      stored.current = false;
      latest.current(null);
    }
  }, [text, tags, markdown]);
}
