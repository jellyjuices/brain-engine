import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  centre,
  edgeSpeed,
  layout,
  moved,
  scrollParent,
  targetIndex,
  visibleEdges,
  type Box,
  type Point,
} from "./drag-geometry.ts";

interface Session {
  key: string;
  from: number;
  to: number;
  nodes: HTMLElement[];
  boxes: Box[];
  scroller: HTMLElement;
  scrollStart: number;
  start: Point;
  at: Point;
  frame: number;
}

interface Landing {
  key: string;
  at: Point;
  nodes: HTMLElement[];
}

const STEP_KEYS: Record<string, -1 | 1> = {
  ArrowUp: -1,
  ArrowLeft: -1,
  ArrowDown: 1,
  ArrowRight: 1,
};

function sameKeys(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((k) => b.includes(k));
}

function place(node: HTMLElement, x: number, y: number) {
  node.style.translate = x || y ? `${x}px ${y}px` : "";
}

function settle(nodes: readonly HTMLElement[]) {
  for (const node of nodes) node.style.transition = "none";
  for (const node of nodes) node.style.translate = "";
  void nodes[0]?.offsetHeight;
  for (const node of nodes) node.style.transition = "";
}

function measure(node: HTMLElement, scroller: HTMLElement): Box {
  const r = node.getBoundingClientRect();
  return { x: r.left, y: r.top + scroller.scrollTop, w: r.width, h: r.height };
}

function shift(s: Session): Point {
  const scrolled = s.scroller.scrollTop - s.scrollStart;
  return { x: s.at.x - s.start.x, y: s.at.y - s.start.y + scrolled };
}

function step(s: Session): number {
  const edges = visibleEdges(s.scroller);
  const speed = edgeSpeed(s.at.y, edges.top, edges.bottom);
  if (speed) s.scroller.scrollTop += speed;
  const d = shift(s);
  const picked = s.boxes[s.from];
  const node = s.nodes[s.from];
  if (!picked || !node) return speed;
  place(node, d.x, d.y);
  const c = centre(picked);
  const to = targetIndex(s.boxes, s.from, { x: c.x + d.x, y: c.y + d.y });
  if (to === s.to) return speed;
  s.to = to;
  const spots = layout(s.boxes, moved([...s.boxes.keys()], s.from, to));
  s.nodes.forEach((n, i) => {
    const box = s.boxes[i];
    const spot = spots[i];
    if (i !== s.from && box && spot) place(n, spot.x - box.x, spot.y - box.y);
  });
  return speed;
}

export function useDragOrder(keys: string[], onReorder: (keys: string[]) => void) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const session = useRef<Session | null>(null);
  const landing = useRef<Landing | null>(null);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const order = picked && sameKeys(picked, keys) ? picked : keys;

  useLayoutEffect(() => {
    const land = landing.current;
    if (!land) return;
    landing.current = null;
    const node = nodes.current.get(land.key);
    settle(land.nodes);
    if (!node) return;
    const now = measure(node, scrollParent(node));
    node.style.transition = "none";
    place(node, land.at.x - now.x, land.at.y - now.y);
    void node.offsetHeight;
    node.style.transition = "";
    node.style.translate = "";
  });

  function tick() {
    const s = session.current;
    if (!s) return;
    s.frame = 0;
    if (step(s)) s.frame = requestAnimationFrame(tick);
  }

  function schedule() {
    const s = session.current;
    if (s && !s.frame) s.frame = requestAnimationFrame(tick);
  }

  function end(commit: boolean) {
    const s = session.current;
    if (!s) return;
    session.current = null;
    cancelAnimationFrame(s.frame);
    setDragging(null);
    const box = s.boxes[s.from];
    const node = s.nodes[s.from];
    if (!box || !node) return;
    const d = shift(s);
    const at = { x: box.x + d.x, y: box.y + d.y };
    if (!commit || s.to === s.from) {
      for (const n of s.nodes) if (n !== node) n.style.translate = "";
      landing.current = { key: s.key, at, nodes: [node] };
      return;
    }
    const next = moved(order, s.from, s.to);
    landing.current = { key: s.key, at, nodes: s.nodes };
    setPicked(next);
    onReorder(next);
  }

  function finish(next: string[]) {
    if (next.join("\n") !== keys.join("\n")) onReorder(next);
  }

  function handle(key: string) {
    return {
      onPointerDown(e: ReactPointerEvent<HTMLElement>) {
        const from = order.indexOf(key);
        const list = order.map((k) => nodes.current.get(k));
        if (session.current || e.button !== 0 || from < 0) return;
        if (!list.every((n): n is HTMLElement => !!n)) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        settle(list);
        const scroller = scrollParent(e.currentTarget);
        const point = { x: e.clientX, y: e.clientY };
        session.current = {
          key,
          from,
          to: from,
          nodes: list,
          boxes: list.map((n) => measure(n, scroller)),
          scroller,
          scrollStart: scroller.scrollTop,
          start: point,
          at: point,
          frame: 0,
        };
        setPicked(order);
        setDragging(key);
        navigator.vibrate?.(8);
      },
      onPointerMove(e: ReactPointerEvent<HTMLElement>) {
        const s = session.current;
        if (s?.key !== key) return;
        s.at = { x: e.clientX, y: e.clientY };
        schedule();
      },
      onPointerUp() {
        if (session.current?.key === key) end(true);
      },
      onPointerCancel() {
        if (session.current?.key === key) end(false);
      },
      onLostPointerCapture() {
        if (session.current?.key === key) end(true);
      },
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (e.key === "Escape" && session.current?.key === key) {
          end(false);
          return;
        }
        const by = STEP_KEYS[e.key];
        if (!by || session.current) return;
        e.preventDefault();
        const from = order.indexOf(key);
        const to = from + by;
        if (to < 0 || to >= order.length) return;
        const next = moved(order, from, to);
        setPicked(next);
        finish(next);
      },
    };
  }

  return {
    order,
    dragging,
    handle,
    ref: (key: string) => (node: HTMLElement | null) => {
      if (node) nodes.current.set(key, node);
      else nodes.current.delete(key);
    },
  };
}
