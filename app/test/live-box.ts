import { fireEvent } from "@testing-library/react";
import { editableText, selectEditable } from "@/lib/platform/editable.ts";

export function typeInto(box: HTMLElement, text: string, caret = text.length) {
  box.focus();
  box.textContent = text;
  selectEditable(box, caret, caret);
  fireEvent.input(box);
}

export function typeMore(box: HTMLElement, more: string) {
  typeInto(box, editableText(box) + more);
}
