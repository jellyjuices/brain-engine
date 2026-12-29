import { useEffect, useRef, useState } from "react";
import { keepCaretInView } from "@/lib/platform/caret.ts";
import type { AddDraft } from "./add-draft.ts";
import { focusAtEnd } from "./focus-end.ts";

export function useAddArea(editing: boolean, restored: AddDraft | null) {
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (editing) requestAnimationFrame(() => focusAtEnd(box.current));
  }, [editing, restored]);

  function toggleFull() {
    setFull(!full);
    const area = box.current;
    area?.addEventListener("transitionend", () => keepCaretInView(area), { once: true });
  }

  return { box, full, setFull, toggleFull };
}
