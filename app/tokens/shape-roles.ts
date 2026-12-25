import type { shapes } from "./shapes.ts";

type ShapeName = keyof typeof shapes;

export const kindShapes = {
  add: "cookie",
  todo: "scallop",
  journal: "blossom",
  person: "egg",
  place: "clover",
  thing: "puff",
  resource: "hexagon",
  intake: "flower",
  other: "circle",
  area: "pebble",
  project: "squircle",
  group: "house",
  topic: "triad",
  event: "burst",
  note: "diamond",
  goal: "pentagon",
  decision: "octagon",
  capture: "shield",
  lens: "arch",
  device: "leaf",
} as const satisfies Record<string, ShapeName>;

const shapeRoles = {
  "journal-sheet": "blossom-square",
  "journal-full": "blossom-full",
  "toast-success": "cookie",
  "toast-error": "burst",
  "toast-warning": "triad",
  "toast-info": "blossom",
  "toast-neutral": "squircle",
  swatch: "cookie",
} as const satisfies Record<string, ShapeName>;

const refs = (map: Record<string, ShapeName>) =>
  Object.fromEntries(Object.entries(map).map(([k, v]) => [k, `shape-${v}`]));

export const shapeRoleTree = { kind: refs(kindShapes), ...refs(shapeRoles) };
