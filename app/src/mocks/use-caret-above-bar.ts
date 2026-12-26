import { useEffect, type RefObject } from "react";

const ROOM = 12;

function scrollerOf(bar: HTMLElement) {
  let at = bar.parentElement;
  while (at && !/auto|scroll/.test(getComputedStyle(at).overflowY)) at = at.parentElement;
  return at;
}

function caretBottom() {
  const selection = document.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return null;
  const range = selection.getRangeAt(0).cloneRange();
  const here = range.getClientRects()[0];
  if (here?.height) return here.bottom;
  range.setStart(range.startContainer, Math.max(0, range.startOffset - 1));
  const before = [...range.getClientRects()].at(-1);
  return before ? before.bottom + before.height : null;
}

export function useCaretAboveBar(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const strip = bar.current;
    const scroller = strip && scrollerOf(strip);
    if (!strip || !scroller) return;

    function reveal() {
      if (!strip?.offsetHeight || !scroller?.contains(document.activeElement)) return;
      const bottom = caretBottom();
      if (bottom === null) return;
      const covered = bottom + ROOM - strip.getBoundingClientRect().top;
      if (covered > 0) scroller.scrollBy({ top: covered });
    }

    const sizes = new ResizeObserver(reveal);
    sizes.observe(scroller);
    sizes.observe(strip);
    document.addEventListener("selectionchange", reveal);
    return () => {
      sizes.disconnect();
      document.removeEventListener("selectionchange", reveal);
    };
  }, [bar]);
}
