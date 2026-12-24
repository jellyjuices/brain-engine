import {
  centre,
  edgeSpeed,
  layout,
  moved,
  targetIndex,
  type Box,
  type Point,
} from "./drag-geometry.ts";

interface Tile {
  node: HTMLElement;
  box: Box;
}

export interface DragSession {
  pointerId: number;
  handle: HTMLElement;
  picked: Tile;
  tiles: Tile[];
  from: number;
  to: number;
  scroller: HTMLElement;
  scrollStart: number;
  scrollEnd: number;
  start: Point;
  at: Point;
  frame: number;
  lastFrame: number;
  listeners: AbortController;
}

export interface Landing {
  picked: HTMLElement;
  nodes: HTMLElement[];
  scroller: HTMLElement;
  at: Point;
}

const FRAME_MS = 16;
const LONGEST_FRAME_MS = 32;

function scrollParent(node: HTMLElement): HTMLElement {
  for (let el = node.parentElement; el; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (/auto|scroll/u.test(overflowY) && el.scrollHeight > el.clientHeight) return el;
  }
  return document.documentElement;
}

function visibleEdges(scroller: HTMLElement) {
  if (scroller === document.documentElement) return { top: 0, bottom: window.innerHeight };
  const { top, bottom } = scroller.getBoundingClientRect();
  return { top: Math.max(0, top), bottom: Math.min(window.innerHeight, bottom) };
}

function measure(node: HTMLElement, scroller: HTMLElement): Box {
  const { left, top, width, height } = node.getBoundingClientRect();
  return { x: left, y: top + scroller.scrollTop, w: width, h: height };
}

function place(node: HTMLElement, x: number, y: number) {
  node.style.translate = x || y ? `${x}px ${y}px` : "";
}

function withoutMotion(nodes: readonly HTMLElement[], change: () => void) {
  for (const node of nodes) node.style.transition = "none";
  change();
  void nodes[0]?.offsetHeight;
  for (const node of nodes) node.style.transition = "";
}

function settle(nodes: readonly HTMLElement[]) {
  withoutMotion(nodes, () => nodes.forEach((node) => place(node, 0, 0)));
}

function travelled(s: DragSession): Point {
  const scrolled = s.scroller.scrollTop - s.scrollStart;
  return { x: s.at.x - s.start.x, y: s.at.y - s.start.y + scrolled };
}

function follow(s: DragSession) {
  const by = travelled(s);
  const middle = centre(s.picked.box);
  const boxes = s.tiles.map((tile) => tile.box);
  place(s.picked.node, by.x, by.y);
  const to = targetIndex(boxes, s.from, { x: middle.x + by.x, y: middle.y + by.y });
  if (to === s.to) return;
  s.to = to;
  const spots = layout(boxes, moved([...boxes.keys()], s.from, to));
  s.tiles.forEach((tile, i) => {
    const spot = spots[i];
    if (tile !== s.picked && spot) place(tile.node, spot.x - tile.box.x, spot.y - tile.box.y);
  });
}

function scrollAtEdge(s: DragSession, now: number): boolean {
  const { top, bottom } = visibleEdges(s.scroller);
  const speed = edgeSpeed(s.at.y, top, bottom);
  const lapse = s.lastFrame ? Math.min(now - s.lastFrame, LONGEST_FRAME_MS) : FRAME_MS;
  const before = s.scroller.scrollTop;
  const by = Math.sign(speed) * Math.ceil(Math.abs(speed) * lapse);
  if (by) s.scroller.scrollTop = Math.max(0, Math.min(s.scrollEnd, before + by));
  const scrolled = s.scroller.scrollTop !== before;
  s.lastFrame = scrolled ? now : 0;
  return scrolled;
}

function schedule(s: DragSession) {
  if (s.frame) return;
  s.frame = requestAnimationFrame((now) => {
    s.frame = 0;
    const scrolled = scrollAtEdge(s, now);
    follow(s);
    if (scrolled) schedule(s);
  });
}

export function startDrag(
  nodes: HTMLElement[],
  from: number,
  handle: HTMLElement,
  pointerId: number,
  start: Point,
): DragSession | null {
  const scroller = scrollParent(handle);
  settle(nodes);
  const tiles = nodes.map((node) => ({ node, box: measure(node, scroller) }));
  const picked = tiles[from];
  if (!picked) return null;
  const session: DragSession = {
    pointerId,
    handle,
    picked,
    tiles,
    from,
    to: from,
    scroller,
    scrollStart: scroller.scrollTop,
    scrollEnd: scroller.scrollHeight - scroller.clientHeight,
    start,
    at: start,
    frame: 0,
    lastFrame: 0,
    listeners: new AbortController(),
  };
  handle.setPointerCapture(pointerId);
  scroller.addEventListener("scroll", () => schedule(session), {
    passive: true,
    signal: session.listeners.signal,
  });
  return session;
}

export function moveDrag(s: DragSession, at: Point) {
  s.at = at;
  schedule(s);
}

function stop(s: DragSession) {
  cancelAnimationFrame(s.frame);
  s.listeners.abort();
  if (s.handle.hasPointerCapture(s.pointerId)) s.handle.releasePointerCapture(s.pointerId);
}

export function dropDrag(s: DragSession) {
  stop(s);
  settle(s.tiles.map((tile) => tile.node));
}

export function endDrag(s: DragSession, keep: boolean): Landing {
  stop(s);
  follow(s);
  if (!keep) s.to = s.from;
  const by = travelled(s);
  const at = { x: s.picked.box.x + by.x, y: s.picked.box.y + by.y };
  const picked = s.picked.node;
  const nodes = s.tiles.map((tile) => tile.node);
  if (s.to !== s.from) return { picked, nodes, scroller: s.scroller, at };
  for (const node of nodes) if (node !== picked) place(node, 0, 0);
  return { picked, nodes: [picked], scroller: s.scroller, at };
}

export function land({ picked, nodes, scroller, at }: Landing) {
  settle(nodes);
  const now = measure(picked, scroller);
  withoutMotion([picked], () => place(picked, at.x - now.x, at.y - now.y));
  place(picked, 0, 0);
}
