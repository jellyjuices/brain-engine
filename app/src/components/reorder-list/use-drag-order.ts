import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useEscape } from "@/hooks/use-escape.ts";
import { moved } from "./drag-geometry.ts";
import {
  dropDrag,
  endDrag,
  land,
  moveDrag,
  startDrag,
  type DragSession,
  type Landing,
} from "./drag-session.ts";

const STEP_KEYS: Record<string, -1 | 1> = {
  ArrowUp: -1,
  ArrowLeft: -1,
  ArrowDown: 1,
  ArrowRight: 1,
};

function sameKeys(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((k) => b.includes(k));
}

function sameOrder(a: readonly string[], b: readonly string[]) {
  return a.join("\n") === b.join("\n");
}

export function useDragOrder(keys: string[], onReorder: (keys: string[]) => void) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const session = useRef<DragSession | null>(null);
  const landing = useRef<Landing | null>(null);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [drag, setDrag] = useState<{ key: string; order: string[] } | null>(null);
  const held = drag?.order ?? picked;
  const order = held && sameKeys(held, keys) ? held : keys;
  const members = [...keys].sort().join("\n");
  if (picked && sameOrder(picked, keys)) setPicked(null);

  useLayoutEffect(() => {
    if (landing.current) land(landing.current);
    landing.current = null;
  });

  useLayoutEffect(() => {
    return () => {
      if (!session.current) return;
      dropDrag(session.current);
      session.current = null;
      setDrag(null);
    };
  }, [members]);

  useEscape(drag !== null, () => end(false));

  function save(next: string[]) {
    setPicked(next);
    if (!sameOrder(next, keys)) onReorder(next);
  }

  function end(keep: boolean) {
    const ended = session.current;
    if (!ended) return;
    session.current = null;
    landing.current = endDrag(ended, keep);
    setDrag(null);
    if (ended.to !== ended.from) save(moved(order, ended.from, ended.to));
  }

  function endFor(e: ReactPointerEvent<HTMLElement>, keep: boolean) {
    if (session.current?.pointerId === e.pointerId) end(keep);
  }

  function handle(key: string) {
    return {
      onPointerDown(e: ReactPointerEvent<HTMLElement>) {
        if (session.current || e.button !== 0) return;
        const tiles = order.flatMap((k) => nodes.current.get(k) ?? []);
        const at = { x: e.clientX, y: e.clientY };
        e.preventDefault();
        session.current = startDrag(tiles, order.indexOf(key), e.currentTarget, e.pointerId, at);
        if (session.current) setDrag({ key, order });
      },
      onPointerMove(e: ReactPointerEvent<HTMLElement>) {
        if (session.current?.pointerId !== e.pointerId) return;
        moveDrag(session.current, { x: e.clientX, y: e.clientY });
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => endFor(e, true),
      onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => endFor(e, false),
      onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => endFor(e, false),
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        const step = STEP_KEYS[e.key];
        if (!step) return;
        e.preventDefault();
        const from = order.indexOf(key);
        const to = from + step;
        if (session.current || to < 0 || to >= order.length) return;
        save(moved(order, from, to));
      },
    };
  }

  return {
    order,
    dragging: drag?.key ?? null,
    handle,
    ref: (key: string) => (node: HTMLElement | null) => {
      if (node) nodes.current.set(key, node);
      else nodes.current.delete(key);
    },
  };
}
