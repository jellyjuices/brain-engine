type Pt = [number, number];

export type Recipe =
  | { kind: "star"; points: number; inner: number; turn?: number }
  | { kind: "poly"; sides: number; turn?: number; squash?: number }
  | { kind: "path"; pts: Pt[] }
  | { kind: "fixed"; css: string };

const SOFT_STEPS = Array.from({ length: 11 }, (_, i) => +(0.015 + i * 0.0285).toFixed(4));
export const SOFTNESS = {
  cut: SOFT_STEPS[0]!,
  firm: SOFT_STEPS[2]!,
  soft: SOFT_STEPS[4]!,
  plush: SOFT_STEPS[7]!,
} as const;
export type Softness = keyof typeof SOFTNESS;

const TAU = Math.PI * 2;

function corners(r: Recipe): Pt[] {
  if (r.kind === "path") return r.pts;
  if (r.kind === "fixed") return [];
  const turn = ((r.turn ?? 0) * Math.PI) / 180 - Math.PI / 2;
  if (r.kind === "poly") {
    return Array.from({ length: r.sides }, (_, i) => {
      const a = turn + (i * TAU) / r.sides;
      return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a) * (r.squash ?? 1)];
    });
  }
  return Array.from({ length: r.points * 2 }, (_, i) => {
    const a = turn + (i * Math.PI) / r.points;
    const rad = i % 2 ? 0.5 * r.inner : 0.5;
    return [0.5 + rad * Math.cos(a), 0.5 + rad * Math.sin(a)];
  });
}

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const len = (a: Pt) => Math.hypot(a[0], a[1]);
const unit = (a: Pt): Pt => [a[0] / len(a), a[1] / len(a)];

function roundCorners(pts: Pt[], radius: number, steps = 7): Pt[] {
  const out: Pt[] = [];
  pts.forEach((v, i) => {
    const prev = pts[(i - 1 + pts.length) % pts.length]!;
    const next = pts[(i + 1) % pts.length]!;
    const u1 = unit(sub(prev, v));
    const u2 = unit(sub(next, v));
    const theta = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    const half = theta / 2;
    let t = radius / Math.tan(half);
    t = Math.min(t, len(sub(prev, v)) / 2, len(sub(next, v)) / 2);
    const r = t * Math.tan(half);
    if (r < 1e-4) return out.push(v);
    const a: Pt = [v[0] + u1[0] * t, v[1] + u1[1] * t];
    const b: Pt = [v[0] + u2[0] * t, v[1] + u2[1] * t];
    const bis = unit([u1[0] + u2[0], u1[1] + u2[1]]);
    const d = r / Math.sin(half);
    const c: Pt = [v[0] + bis[0] * d, v[1] + bis[1] * d];
    const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]);
    let delta = Math.atan2(b[1] - c[1], b[0] - c[0]) - a0;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    for (let s = 0; s <= steps; s++) {
      const ang = a0 + (delta * s) / steps;
      out.push([c[0] + r * Math.cos(ang), c[1] + r * Math.sin(ang)]);
    }
  });
  return out;
}

function fit(pts: Pt[]): Pt[] {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return pts.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
}

export function clipPath(recipe: Recipe, radius: number): string {
  if (recipe.kind === "fixed") return recipe.css;
  const pts = fit(roundCorners(corners(recipe), radius));
  return `polygon(${pts.map(([x, y]) => `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`).join(",")})`;
}

const EGG =
  "polygon(50% 0%,60.8% 1.7%,71.3% 6.7%,81% 14.6%,89.4% 25%,95.7% 37.1%,99.4% 50%,99.7% 62.9%,96.2% 75%,88.9% 85.4%,78.1% 93.3%,64.8% 98.3%,50% 100%,35.2% 98.3%,21.9% 93.3%,11.1% 85.4%,3.8% 75%,0.3% 62.9%,0.6% 50%,4.3% 37.1%,10.6% 25%,19% 14.6%,28.7% 6.7%,39.2% 1.7%)";

export const SHAPE_RECIPES = {
  cookie: { kind: "star", points: 9, inner: 0.84 },
  scallop: { kind: "star", points: 12, inner: 0.9 },
  blossom: { kind: "star", points: 5, inner: 0.74 },
  egg: { kind: "fixed", css: EGG },
  clover: { kind: "star", points: 4, inner: 0.46, turn: 45 },
  puff: { kind: "star", points: 8, inner: 0.86 },
  hexagon: { kind: "poly", sides: 6, turn: 90 },
  flower: { kind: "star", points: 8, inner: 0.64 },
  circle: { kind: "fixed", css: "circle(50% at 50% 50%)" },
  pebble: {
    kind: "path",
    pts: [
      [0.42, 0.02],
      [0.86, 0.2],
      [0.94, 0.66],
      [0.6, 0.92],
      [0.12, 0.86],
      [0.06, 0.38],
    ],
  },
  squircle: { kind: "poly", sides: 4, turn: 45 },
  house: {
    kind: "path",
    pts: [
      [0.5, 0],
      [1, 0.38],
      [1, 1],
      [0, 1],
      [0, 0.38],
    ],
  },
  triad: { kind: "poly", sides: 3 },
  burst: { kind: "star", points: 8, inner: 0.62 },
  diamond: { kind: "poly", sides: 4 },
  star: { kind: "star", points: 5, inner: 0.5 },
  octagon: { kind: "poly", sides: 8, turn: 22.5 },
  shield: {
    kind: "path",
    pts: [
      [0, 0],
      [1, 0],
      [1, 0.5],
      [0.5, 1],
      [0, 0.5],
    ],
  },
  arch: {
    kind: "path",
    pts: [
      [0, 0.5],
      [0.15, 0.15],
      [0.5, 0],
      [0.85, 0.15],
      [1, 0.5],
      [1, 1],
      [0, 1],
    ],
  },
  page: {
    kind: "path",
    pts: [
      [0.1, 0],
      [0.66, 0],
      [0.9, 0.24],
      [0.9, 1],
      [0.1, 1],
    ],
  },
  pentagon: { kind: "poly", sides: 5 },
} satisfies Record<string, Recipe>;

type RecipeName = keyof typeof SHAPE_RECIPES;

export type ShapeSet = "today" | "polygons" | "stars";

export const KIND_ORDER = [
  "add",
  "todo",
  "journal",
  "person",
  "place",
  "thing",
  "resource",
  "intake",
  "other",
] as const;

export type Kind = (typeof KIND_ORDER)[number];

const TODAY: Record<Kind, RecipeName> = {
  add: "cookie",
  todo: "scallop",
  journal: "blossom",
  person: "egg",
  place: "clover",
  thing: "puff",
  resource: "hexagon",
  intake: "flower",
  other: "circle",
};

const POLYGONS: Record<Kind, Recipe> = {
  add: SHAPE_RECIPES.octagon,
  todo: SHAPE_RECIPES.squircle,
  journal: SHAPE_RECIPES.pentagon,
  person: SHAPE_RECIPES.circle,
  place: SHAPE_RECIPES.house,
  thing: SHAPE_RECIPES.hexagon,
  resource: SHAPE_RECIPES.page,
  intake: SHAPE_RECIPES.diamond,
  other: SHAPE_RECIPES.triad,
};

const STARS: Record<Kind, Recipe> = {
  add: { kind: "star", points: 10, inner: 0.78 },
  todo: { kind: "star", points: 4, inner: 0.62, turn: 45 },
  journal: { kind: "star", points: 5, inner: 0.76 },
  person: { kind: "star", points: 16, inner: 0.93 },
  place: { kind: "star", points: 3, inner: 0.62 },
  thing: { kind: "star", points: 6, inner: 0.72 },
  resource: { kind: "star", points: 8, inner: 0.86 },
  intake: { kind: "star", points: 7, inner: 0.74 },
  other: { kind: "star", points: 12, inner: 0.9 },
};

export function kindRecipe(set: ShapeSet, kind: Kind): Recipe {
  if (set === "polygons") return POLYGONS[kind];
  if (set === "stars") return STARS[kind];
  return SHAPE_RECIPES[TODAY[kind]];
}

export function shapeVars(set: ShapeSet, radius: number): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const kind of KIND_ORDER)
    vars[`--shape-${TODAY[kind]}`] = clipPath(kindRecipe(set, kind), radius);
  return vars;
}
