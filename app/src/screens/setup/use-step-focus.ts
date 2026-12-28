import { useEffect, useRef } from "react";

export function useStepFocus(step: string) {
  const area = useRef<HTMLDivElement>(null);
  const shown = useRef(step);

  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    area.current?.querySelector<HTMLElement>("h1, h2")?.focus();
  }, [step]);

  return area;
}
