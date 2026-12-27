import { useLayoutEffect, useRef } from "react";

export function usePageFocus(shown: string | undefined) {
  const page = useRef<HTMLDivElement>(null);
  const last = useRef(shown);

  useLayoutEffect(() => {
    if (last.current === shown) return;
    last.current = shown;
    page.current?.focus({ preventScroll: true });
    page.current?.closest("main")?.scrollTo?.({ top: 0 });
  }, [shown]);

  return page;
}
