import { useMemo, useRef, type MouseEvent, type PointerEvent } from "react";

const MIN_DISTANCE = 56;
const RATIO = 1.5;
const DRAG_START = 12;

export const OWN_SWIPE = { "data-own-swipe": "" } as const;

function isSideways(dx: number, dy: number, min: number) {
  return Math.abs(dx) >= min && Math.abs(dx) >= Math.abs(dy) * RATIO;
}

export function useTabSwipe<T extends string>(
  values: readonly T[],
  value: T,
  onChange: (next: T) => void,
  onDrag?: (dx: number | null) => void,
) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  const dragging = useRef(false);

  return useMemo(() => {
    function reset() {
      start.current = null;
      if (dragging.current && onDrag) {
        onDrag(null);
      }
      dragging.current = false;
    }
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        swiped.current = false;
        if (!e.isPrimary || e.button !== 0) return reset();
        if ((e.target as Element).closest("[data-own-swipe]")) return reset();
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        if (start.current === null) return;
        if (start.current.id !== e.pointerId) return;
        const dx = e.clientX - start.current.x;
        const dy = e.clientY - start.current.y;
        if (!dragging.current) {
          if (!isSideways(dx, dy, DRAG_START)) return;
          dragging.current = true;
        }
        if (onDrag) {
          onDrag(dx);
        }
      },
      onPointerUp(e: PointerEvent<HTMLElement>) {
        const s = start.current;
        if (s?.id !== e.pointerId) return reset();
        if (dragging.current) swiped.current = true;
        reset();
        const dx = e.clientX - s.x;
        if (!isSideways(dx, e.clientY - s.y, MIN_DISTANCE)) return;
        const next = values[values.indexOf(value) + (dx < 0 ? 1 : -1)];
        if (next !== undefined) onChange(next);
      },
      onPointerCancel: reset,
      onClickCapture(e: MouseEvent<HTMLElement>) {
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    };
  }, [values, value, onChange, onDrag]);
}
