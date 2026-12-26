import { useRef } from "react";

export function useReturnFocus() {
  const opener = useRef<Element | null>(null);

  function rememberOpener(element: Element | null) {
    opener.current ??= element;
  }

  function returnFocus() {
    const element = opener.current;
    opener.current = null;
    if (element instanceof HTMLElement && element.isConnected) element.focus();
  }

  return { rememberOpener, returnFocus };
}
