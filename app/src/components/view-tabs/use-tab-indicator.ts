import { useLayoutEffect, useRef, useState } from "react";

function reveal(list: HTMLElement) {
  const active = list.querySelector<HTMLElement>('[data-state="active"]');
  if (!active || typeof list.scrollTo !== "function") return;
  const left = active.offsetLeft;
  const right = left + active.offsetWidth;
  if (left < list.scrollLeft) list.scrollTo({ left, behavior: "smooth" });
  else if (right > list.scrollLeft + list.clientWidth)
    list.scrollTo({ left: right - list.clientWidth, behavior: "smooth" });
}

export const useTabIndicator = (value: string) => {
  const list = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ x: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const active = el.querySelector<HTMLElement>('[data-state="active"]');
      if (active) setBox(() => ({ x: active.offsetLeft, width: active.offsetWidth, ready: true }));
    };
    measure();
    reveal(el);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return { list, box };
};
