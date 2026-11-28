import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { setPileOpen } from "./toast-store.ts";

const CLOSE_SWIPE = 40;
const TAP_SLOP = 10;

function swallowNextClick() {
  function stop(e: Event) {
    e.stopPropagation();
    e.preventDefault();
    clean();
  }
  function clean() {
    document.removeEventListener("click", stop, true);
    document.removeEventListener("pointerdown", clean, true);
  }
  document.addEventListener("click", stop, true);
  document.addEventListener("pointerdown", clean, true);
}

export function useToastPile(open: boolean, count: number) {
  const viewport = useRef<HTMLOListElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const travel = useRef(0);
  const outsideFocus = useRef<HTMLElement | null>(null);

  function restoreFocus() {
    const target = outsideFocus.current;
    if (target?.isConnected) target.focus();
  }

  useEffect(() => {
    function track(e: FocusEvent) {
      const target = e.target as HTMLElement;
      if (!viewport.current?.contains(target)) outsideFocus.current = target;
    }
    document.addEventListener("focusin", track);
    return () => document.removeEventListener("focusin", track);
  }, []);

  useEffect(() => {
    if (!open) return;
    function outside(e: globalThis.PointerEvent) {
      if (viewport.current?.contains(e.target as Node)) return;
      setPileOpen(false);
      swallowNextClick();
    }
    function escape(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") setPileOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    viewport.current?.querySelector<HTMLElement>("li:last-child button")?.focus();
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      restoreFocus();
    };
  }, [open]);

  function onPointerDown(e: PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY };
    travel.current = 0;
  }

  function onPointerUp(e: PointerEvent) {
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    travel.current = Math.hypot(dx, dy);
    if (open && dy > CLOSE_SWIPE && dy > Math.abs(dx)) setPileOpen(false);
  }

  function onClickCapture(e: MouseEvent) {
    const swiped = travel.current > TAP_SLOP;
    travel.current = 0;
    if (open || swiped || count < 2) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    setPileOpen(true);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (open || count < 2 || (e.key !== "Enter" && e.key !== " ")) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    e.preventDefault();
    setPileOpen(true);
  }

  return {
    viewport,
    restoreFocus,
    handlers: { onPointerDown, onPointerUp, onClickCapture, onKeyDown },
  };
}
