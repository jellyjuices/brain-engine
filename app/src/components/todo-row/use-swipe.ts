import { useCallback, useMemo, useRef, useState, type PointerEvent, type MouseEvent } from "react";

const slop = 8;

export type SwipeWidths = { start: number; end: number };

const none: SwipeWidths = { start: 0, end: 0 };

export const useSwipe = (measure: () => SwipeWidths, disabled?: boolean) => {
  const [offset, setOffsetState] = useState(0);
  const [widths, setWidths] = useState<SwipeWidths>(none);
  const [dragging, setDragging] = useState(false);
  const offsetRef = useRef(0);
  const start = useRef({ x: 0, y: 0, base: 0, widths: none, active: false, moved: false });

  const setOffset = useCallback((next: number) => {
    offsetRef.current = next;
    setOffsetState(next);
  }, []);

  const open = useCallback(
    (side: "start" | "end") => {
      const full = measure();
      setWidths(full);
      setOffset(side === "end" ? -full.end : full.start);
    },
    [measure, setOffset],
  );
  const close = useCallback(() => setOffset(0), [setOffset]);

  const handlers = useMemo(() => {
    function onPointerUp() {
      const s = start.current;
      if (!s.active) return;
      s.active = false;
      if (!s.moved) return;
      setDragging(false);
      const now = offsetRef.current;
      if (now < -s.widths.end / 2) setOffset(-s.widths.end);
      else if (now > s.widths.start / 2) setOffset(s.widths.start);
      else setOffset(0);
    }
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (disabled || e.button !== 0) return;
        const full = measure();
        setWidths(full);
        start.current = {
          x: e.clientX,
          y: e.clientY,
          base: offsetRef.current,
          widths: full,
          active: true,
          moved: false,
        };
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const s = start.current;
        if (!s.active) return;
        const dx = e.clientX - s.x;
        if (!s.moved) {
          if (Math.abs(dx) < slop || Math.abs(dx) < Math.abs(e.clientY - s.y)) return;
          s.moved = true;
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        setOffset(Math.max(-s.widths.end, Math.min(s.widths.start, s.base + dx)));
      },
      onPointerUp,
      onPointerCancel: onPointerUp,
      onClickCapture(e: MouseEvent<HTMLElement>) {
        if (!start.current.moved && offsetRef.current === 0) return;
        start.current.moved = false;
        e.preventDefault();
        e.stopPropagation();
        if (offsetRef.current !== 0) setOffset(0);
      },
    };
  }, [disabled, measure, setOffset]);

  const reach = offset < 0 ? widths.end : widths.start;
  const progress = reach > 0 ? Math.min(1, Math.abs(offset) / reach) : 0;
  return { offset, progress, dragging, open, close, handlers };
};
