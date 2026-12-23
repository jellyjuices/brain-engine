import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import { useTabSwipe } from "@/hooks/use-tab-swipe.ts";
import type { TodoView } from "@shared/todos/index.ts";

const EDGE_PULL = 0.3;
const SLIDE_LIMIT_MS = 400;

interface Slide {
  from: TodoView;
  to: TodoView;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function useTodoPages(
  views: readonly TodoView[],
  view: TodoView,
  setView: (next: TodoView) => void,
) {
  const [offset, setOffset] = useState<number | null>(null);
  const [slide, setSlide] = useState<Slide | null>(null);
  const [peek, setPeek] = useState(false);
  const dragging = useRef(false);

  if (slide && slide.from !== view) setSlide(null);
  const leaving = slide?.from === view ? slide.to : null;
  const target = leaving ?? view;

  function drag(dx: number | null) {
    dragging.current = dx !== null;
    if (dx === null) {
      setOffset(null);
      if (prefersReducedMotion()) setPeek(false);
      return;
    }
    if (leaving) setView(leaving);
    const beside = views[views.indexOf(target) + (dx < 0 ? 1 : -1)];
    setOffset(beside ? dx : dx * EDGE_PULL);
    setPeek(true);
  }

  function commit(next: TodoView) {
    if (leaving || prefersReducedMotion()) {
      setView(next);
      setPeek(false);
      return;
    }
    setSlide({ from: view, to: next });
    setPeek(true);
  }

  function settled() {
    if (leaving) setView(leaving);
    setPeek(false);
  }

  const onLimit = useEffectEvent(settled);
  const released = offset === null;
  useEffect(() => {
    if (!peek || !released) return;
    const limit = setTimeout(() => onLimit(), SLIDE_LIMIT_MS);
    return () => clearTimeout(limit);
  }, [peek, released, leaving]);

  const tabSwipe = useTabSwipe(views, target, commit, drag);
  const swipe = {
    ...tabSwipe,
    onPointerMove(e: PointerEvent<HTMLElement>) {
      tabSwipe.onPointerMove(e);
      if (dragging.current) e.currentTarget.setPointerCapture(e.pointerId);
    },
  };

  return { swipe, offset, leaving, peek, settled };
}
