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

const goals = ["Run far", "Sleep well", "Read more"];

describe("moved", () => {
  it.each([
    { name: "first to last", from: 0, to: 2, order: ["Sleep well", "Read more", "Run far"] },
    { name: "last to first", from: 2, to: 0, order: ["Read more", "Run far", "Sleep well"] },
  ])("$name", ({ from, to, order }) => {
    expect(moved(goals, from, to)).toEqual(order);
  });
});

describe("targetIndex", () => {
  it.each([
    { name: "above the middle of a tall tile stays first", y: 160, place: 0 },
    { name: "past the middle of a tall tile is second", y: 170, place: 1 },
    { name: "past every middle is last", y: 330, place: 2 },
  ])("in a column, a short tile $name", ({ y, place }) => {
    expect(targetIndex(column, 0, { x: 150, y })).toBe(place);
  });

  it("in a column, moving sideways does not change the place", () => {
    expect(targetIndex(column, 1, { x: 900, y: 166 })).toBe(1);
  });

  it.each([
    { name: "to the right", from: 0, at: { x: 150, y: 40 }, place: 1 },
    { name: "down and right", from: 0, at: { x: 160, y: 160 }, place: 3 },
    { name: "back to the start", from: 3, at: { x: 10, y: 10 }, place: 0 },
  ])("in a grid, a tile moved $name takes the nearest cell", ({ from, at, place }) => {
    expect(targetIndex(grid, from, at)).toBe(place);
  });
});

describe("layout", () => {
  it("in a column, tiles stack by their own heights in the new order", () => {
    expect(layout(column, [1, 0, 2]).map((spot) => spot.y)).toEqual([216, 0, 282]);
  });

  it("in a grid, each tile takes the cell of its new place", () => {
    expect(layout(grid, [1, 2, 3, 0])).toEqual([
      { x: 108, y: 108 },
      { x: 0, y: 0 },
      { x: 108, y: 0 },
      { x: 0, y: 108 },
    ]);
  });
});

describe("edgeSpeed", () => {
  it.each([
    { name: "in the middle is still", y: 400, speed: 0 },
    { name: "at the top edge goes up at full speed", y: 0, speed: -1.1 },
    { name: "halfway into the bottom edge is a quarter of full speed", y: 764, speed: 0.275 },
    { name: "past the bottom edge is never faster than full speed", y: 900, speed: 1.1 },
  ])("$name", ({ y, speed }) => {
    expect(edgeSpeed(y, 0, 800)).toBeCloseTo(speed);
  });
});
