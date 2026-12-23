import { useLayoutEffect, useRef } from "react";

function reveal(list: HTMLElement) {
  const active = list.querySelector<HTMLElement>("[data-active]");
  if (!active || typeof list.scrollTo !== "function") return;
  const left = active.offsetLeft;
  const right = left + active.offsetWidth;
  if (left < list.scrollLeft) list.scrollTo({ left, behavior: "smooth" });
  else if (right > list.scrollLeft + list.clientWidth)
    list.scrollTo({ left: right - list.clientWidth, behavior: "smooth" });
}

export const useRevealActiveTab = (value: string) => {
  const list = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (list.current) reveal(list.current);
  }, [value]);

  return list;
};
