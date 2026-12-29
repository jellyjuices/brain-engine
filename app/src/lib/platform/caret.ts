function caretRect(range: Range, area: HTMLElement): DOMRect | null {
  const rect = range.getBoundingClientRect();
  if (rect.height) return rect;
  const node = range.endContainer;
  const holder = node instanceof Element ? node : node.parentElement;
  const line =
    holder === area ? (node.childNodes[range.endOffset] ?? area.lastElementChild) : holder;
  return line instanceof Element ? line.getBoundingClientRect() : null;
}

export function keepCaretInView(area: HTMLElement | null): void {
  const selection = document.getSelection();
  if (!area || !selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (!area.contains(range.endContainer)) return;
  const caret = caretRect(range, area);
  if (!caret) return;
  const box = area.getBoundingClientRect();
  if (caret.bottom > box.bottom) area.scrollTop += caret.bottom - box.bottom + caret.height;
  else if (caret.top < box.top) area.scrollTop -= box.top - caret.top + caret.height;
}
