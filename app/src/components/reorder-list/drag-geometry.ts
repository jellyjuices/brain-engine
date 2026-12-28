export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

const EDGE = 72;
const MAX_SPEED = 18;

export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

export function centre(box: Box): Point {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

function isColumn(boxes: readonly Box[]) {
  const left = boxes[0]?.x ?? 0;
  return boxes.every((b) => Math.abs(b.x - left) < 1);
}

export function targetIndex(boxes: readonly Box[], from: number, at: Point): number {
  if (isColumn(boxes)) {
    return boxes.filter((b, i) => i !== from && centre(b).y < at.y).length;
  }
  let best = from;
  let bestDistance = Infinity;
  boxes.forEach((b, i) => {
    const c = centre(b);
    const distance = (c.x - at.x) ** 2 + (c.y - at.y) ** 2;
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

export function layout(boxes: readonly Box[], order: readonly number[]): Point[] {
  const spots = boxes.map((b) => ({ x: b.x, y: b.y }));
  const first = boxes[0];
  if (!first) return spots;
  if (!isColumn(boxes)) {
    order.forEach((item, slot) => {
      const cell = boxes[slot];
      if (cell) spots[item] = { x: cell.x, y: cell.y };
    });
    return spots;
  }
  const second = boxes[1];
  const gap = second ? second.y - (first.y + first.h) : 0;
  let y = first.y;
  for (const item of order) {
    const box = boxes[item];
    if (!box) continue;
    spots[item] = { x: box.x, y };
    y += box.h + gap;
  }
  return spots;
}

function ease(depth: number) {
  return MAX_SPEED * Math.min(1, depth / EDGE) ** 2;
}

export function edgeSpeed(y: number, top: number, bottom: number): number {
  if (y < top + EDGE) return -ease(top + EDGE - y);
  if (y > bottom - EDGE) return ease(y - (bottom - EDGE));
  return 0;
}

export function scrollParent(node: HTMLElement): HTMLElement {
  for (let el = node.parentElement; el; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
      return el;
    }
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

export function measure(node: HTMLElement, scroller: HTMLElement): Box {
  const r = node.getBoundingClientRect();
  return { x: r.left, y: r.top + scroller.scrollTop, w: r.width, h: r.height };
}

export function place(node: HTMLElement, x: number, y: number) {
  node.style.translate = x || y ? `${x}px ${y}px` : "";
}

export function settle(nodes: readonly HTMLElement[]) {
  for (const node of nodes) node.style.transition = "none";
  for (const node of nodes) node.style.translate = "";
  void nodes[0]?.offsetHeight;
  for (const node of nodes) node.style.transition = "";
}

export function visibleEdges(scroller: HTMLElement): { top: number; bottom: number } {
  if (scroller === document.scrollingElement || scroller === document.documentElement) {
    return { top: 0, bottom: window.innerHeight };
  }
  const r = scroller.getBoundingClientRect();
  return { top: Math.max(0, r.top), bottom: Math.min(window.innerHeight, r.bottom) };
}
