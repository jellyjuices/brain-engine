export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  w: number;
  h: number;
}

const EDGE = 72;
const TOP_SPEED = 1.1;

export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function centre(box: Box): Point {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

function isColumn(boxes: readonly Box[]) {
  const left = boxes[0]?.x ?? 0;
  return boxes.every((box) => Math.abs(box.x - left) < 1);
}

export function targetIndex(boxes: readonly Box[], from: number, at: Point): number {
  if (isColumn(boxes)) {
    return boxes.filter((box, i) => i !== from && centre(box).y < at.y).length;
  }
  const distances = boxes.map((box) => Math.hypot(centre(box).x - at.x, centre(box).y - at.y));
  return distances.indexOf(Math.min(...distances));
}

function stacked(boxes: readonly Box[], order: readonly number[]): Point[] {
  const [first, second] = boxes;
  const spots: Point[] = boxes.map(({ x, y }) => ({ x, y }));
  if (!first || !second) return spots;
  const gap = second.y - (first.y + first.h);
  let y = first.y;
  for (const item of order) {
    const box = boxes[item];
    if (!box) continue;
    spots[item] = { x: box.x, y };
    y += box.h + gap;
  }
  return spots;
}

export function layout(boxes: readonly Box[], order: readonly number[]): Point[] {
  if (isColumn(boxes)) return stacked(boxes, order);
  return boxes.map((box, item) => {
    const { x, y } = boxes[order.indexOf(item)] ?? box;
    return { x, y };
  });
}

function ease(depth: number) {
  return TOP_SPEED * Math.min(1, depth / EDGE) ** 2;
}

export function edgeSpeed(y: number, top: number, bottom: number): number {
  if (y < top + EDGE) return -ease(top + EDGE - y);
  if (y > bottom - EDGE) return ease(y - (bottom - EDGE));
  return 0;
}
