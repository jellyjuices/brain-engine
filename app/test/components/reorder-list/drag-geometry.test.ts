import { describe, expect, it } from "vitest";
import {
  edgeSpeed,
  layout,
  moved,
  targetIndex,
  type Box,
} from "@/components/reorder-list/drag-geometry.ts";

const column: Box[] = [
  { x: 0, y: 0, w: 300, h: 50 },
  { x: 0, y: 66, w: 300, h: 200 },
  { x: 0, y: 282, w: 300, h: 80 },
];

const grid: Box[] = [
  { x: 0, y: 0, w: 100, h: 100 },
  { x: 108, y: 0, w: 100, h: 100 },
  { x: 0, y: 108, w: 100, h: 100 },
  { x: 108, y: 108, w: 100, h: 100 },
];

describe("drag geometry", () => {
  it("moved puts one item at a new place", () => {
    expect([moved(["a", "b", "c"], 0, 2), moved(["a", "b", "c"], 2, 0)]).toEqual([
      ["b", "c", "a"],
      ["c", "a", "b"],
    ]);
  });

  it("in a column, a short tile passes a tall one only once its centre passes the tall one's centre", () => {
    expect([
      targetIndex(column, 0, { x: 150, y: 160 }),
      targetIndex(column, 0, { x: 150, y: 170 }),
      targetIndex(column, 0, { x: 150, y: 330 }),
    ]).toEqual([0, 1, 2]);
  });

  it("in a column, moving sideways does not change the place", () => {
    expect(targetIndex(column, 1, { x: 900, y: 166 })).toBe(1);
  });

  it("in a grid, the nearest cell is the place", () => {
    expect([
      targetIndex(grid, 0, { x: 150, y: 40 }),
      targetIndex(grid, 0, { x: 160, y: 160 }),
      targetIndex(grid, 3, { x: 10, y: 10 }),
    ]).toEqual([1, 3, 0]);
  });

  it("in a column, tiles stack by their own heights in the new order", () => {
    expect(layout(column, [1, 0, 2]).map((p) => p.y)).toEqual([216, 0, 282]);
  });

  it("in a grid, each tile takes the cell of its new place", () => {
    expect(layout(grid, [1, 2, 3, 0])[0]).toEqual({ x: 108, y: 108 });
  });

  it("scrolls near an edge, faster closer to it, and not in the middle", () => {
    const near = edgeSpeed(780, 0, 800);
    const nearer = edgeSpeed(798, 0, 800);
    expect([
      edgeSpeed(400, 0, 800),
      Math.sign(edgeSpeed(10, 0, 800)),
      Math.sign(near),
      Math.sign(nearer - near),
    ]).toEqual([0, -1, 1, 1]);
  });
});
