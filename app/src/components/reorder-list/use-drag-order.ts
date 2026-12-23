import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

interface Drag {
  key: string;
  start: { x: number; y: number };
  at: { x: number; y: number };
  origin: { x: number; y: number };
}

const STEP_KEYS: Record<string, -1 | 1> = {
  ArrowUp: -1,
  ArrowLeft: -1,
  ArrowDown: 1,
  ArrowRight: 1,
};

function moved(keys: string[], key: string, to: number): string[] {
  const rest = keys.filter((k) => k !== key);
  return [...rest.slice(0, to), key, ...rest.slice(to)];
}

function sameKeys(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((k) => b.includes(k));
}

export function useDragOrder(keys: string[], onReorder: (keys: string[]) => void) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const [picked, setPicked] = useState<string[] | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const order = picked && sameKeys(picked, keys) ? picked : keys;
  if (picked && !drag && picked.join("\n") === keys.join("\n")) setPicked(null);

  useLayoutEffect(() => {
    const node = drag && nodes.current.get(drag.key);
    if (!drag || !node) return;
    const x = drag.at.x - drag.start.x + drag.origin.x - node.offsetLeft;
    const y = drag.at.y - drag.start.y + drag.origin.y - node.offsetTop;
    node.style.translate = `${x}px ${y}px`;
    return () => {
      node.style.translate = "";
    };
  }, [drag, order]);

  function hit(x: number, y: number, key: string): number {
    return order.findIndex((k) => {
      if (k === key) return false;
      const r = nodes.current.get(k)?.getBoundingClientRect();
      return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  }

  function finish(next: string[]) {
    if (next.join("\n") !== keys.join("\n")) onReorder(next);
  }

  function handle(key: string) {
    return {
      onPointerDown(e: ReactPointerEvent<HTMLElement>) {
        const node = nodes.current.get(key);
        if (!node || e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const point = { x: e.clientX, y: e.clientY };
        setPicked(order);
        setDrag({
          key,
          start: point,
          at: point,
          origin: { x: node.offsetLeft, y: node.offsetTop },
        });
      },
      onPointerMove(e: ReactPointerEvent<HTMLElement>) {
        if (drag?.key !== key) return;
        const over = hit(e.clientX, e.clientY, key);
        if (over >= 0) setPicked(moved(order, key, over));
        setDrag({ ...drag, at: { x: e.clientX, y: e.clientY } });
      },
      onPointerUp() {
        if (drag?.key !== key) return;
        setDrag(null);
        finish(order);
      },
      onPointerCancel() {
        setDrag(null);
        setPicked(null);
      },
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        const step = STEP_KEYS[e.key];
        if (!step) return;
        e.preventDefault();
        const to = order.indexOf(key) + step;
        if (to < 0 || to >= order.length) return;
        const next = moved(order, key, to);
        setPicked(next);
        finish(next);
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
