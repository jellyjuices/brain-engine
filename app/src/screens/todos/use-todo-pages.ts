import { useCallback, useState } from "react";
import { useTabSwipe } from "@/hooks/use-tab-swipe.ts";
import type { TodoView } from "@shared/todos/index.ts";

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useTodoPages(
  views: readonly TodoView[],
  view: TodoView,
  setView: (next: TodoView) => void,
) {
  const [offset, setOffset] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<TodoView | null>(null);
  const [peek, setPeek] = useState(false);

  const commit = useCallback(
    (next: TodoView) => {
      if (prefersReducedMotion()) {
        setView(next);
        setPeek(false);
      } else {
        setLeaving(next);
      }
    },
    [setView],
  );

  const drag = useCallback(
    (dx: number | null) => {
      if (dx === null) {
        setOffset(null);
        if (prefersReducedMotion()) {
          setPeek(false);
        }
      } else {
        const idx = views.indexOf(view);
        const atEdge = (dx > 0 && idx === 0) || (dx < 0 && idx === views.length - 1);
        setOffset(dx * (atEdge ? 0.3 : 1));
        setPeek(true);
      }
    },
    [views, view],
  );

  const swipe = useTabSwipe(views, view, commit, drag);

  const settled = useCallback(() => {
    if (leaving !== null) {
      setView(leaving);
      setLeaving(null);
      setOffset(null);
      setPeek(false);
    } else {
      setPeek(false);
    }
  }, [leaving, setView]);

  const resting = offset === null && leaving === null;

  return { swipe, offset, leaving, peek, settled, resting };
}
