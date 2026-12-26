import { color, font } from "./primitives.ts";
import { lchToSrgb, toHex } from "./oklch.ts";
import { KIND_ORDER, SOFTNESS, shapeVars, type ShapeSet, type Softness } from "./shape-gen.ts";
import { kindShapes } from "./shape-roles.ts";
import { shapes } from "./shapes.ts";

export type Accent = { hue: number; chroma: number };

type LookShapes =
  { shapes: "today"; softness?: undefined } | { shapes: ShapeSet; softness: Softness };

export type Look = LookShapes & {
  id: string;
  name: string;
  why: string;
  accent?: Accent;
  neutralHue?: number;
  radius: number;
  display?: string;
};

export const LOOKS: readonly Look[] = [
  {
    id: "seafoam",
    name: "Seafoam",
    why: "The app as it is today. Nothing changes.",
    shapes: "today",
    radius: 1,
  },
  {
    id: "fridge",
    name: "Fridge door",
    why: "Notes held up by magnets: tomato red, chunky letters, every corner rounded like a magnet.",
    accent: { hue: 32, chroma: 1.45 },
    neutralHue: 235,
    shapes: "stars",
    softness: "plush",
    radius: 1.25,
    display: '"Fredoka", sans-serif',
  },
  {
    id: "receipt",
    name: "Receipt",
    why: "A list on the back of a till slip: faded thermal lilac, printer type, torn square corners.",
    accent: { hue: 300, chroma: 0.75 },
    neutralHue: 300,
    shapes: "polygons",
    softness: "cut",
    radius: 0.25,
    display: '"Space Mono", monospace',
  },
  {
    id: "glovebox",
    name: "Glovebox",
    why: "The car papers and a pen: dashboard amber, condensed manual type, firm moulded plastic corners.",
    accent: { hue: 72, chroma: 1.4 },
    neutralHue: 255,
    shapes: "polygons",
    softness: "firm",
    radius: 0.5,
    display: '"Barlow Condensed", sans-serif',
  },
  {
    id: "mirror",
    name: "Steamed mirror",
    why: "A word written with a finger after a shower: fog grey, pale aqua, today's shapes gone very soft.",
    accent: { hue: 205, chroma: 0.6 },
    neutralHue: 215,
    shapes: "today",
    softness: "plush",
    radius: 1.5,
  },
];

const ACCENT_L = [0.92, 0.87, 0.82, 0.75, 0.66, 0.57, 0.46, 0.34, 0.2];
const ACCENT_C = [0.045, 0.075, 0.085, 0.095, 0.095, 0.088, 0.072, 0.052, 0.02];
const NEUTRAL_L = [0.975, 0.93, 0.85, 0.765, 0.62, 0.465, 0.33, 0.235, 0.165];
const NEUTRAL_C = 0.008;
const STEPS = ACCENT_L.map((_, i) => String((i + 1) * 100));
const COMPANION_TURN = 212.5;
const CHARACTER = { l: 0.77, c: 0.098 };
const GROUNDS = {
  "ground-light": { l: 0.803, c: 0.08 },
  "ground-dark": { l: 0.638, c: 0.08 },
  "night-light": { l: 0.833, c: 0.068 },
  "night-dark": { l: 0.569, c: 0.068 },
};

function hexAt(l: number, c: number, h: number) {
  return toHex(lchToSrgb({ l, c, h }));
}

function rampVars(name: string, values: string[]) {
  return Object.fromEntries(STEPS.map((step, i) => [`--color-${name}-${step}`, values[i]!]));
}

function todayRamp(ramp: Record<string, string>) {
  return STEPS.map((step) => ramp[step]!);
}

function accentRamp(accent: Accent | undefined) {
  if (!accent) return todayRamp(color.accent);
  return ACCENT_L.map((l, i) => hexAt(l, ACCENT_C[i]! * accent.chroma, accent.hue));
}

function neutralRamp(hue: number | undefined) {
  if (hue === undefined) return todayRamp(color.neutral);
  return NEUTRAL_L.map((l) => hexAt(l, NEUTRAL_C, hue));
}

function drawingColours(accent: Accent | undefined): Record<string, string> {
  if (!accent) return color.drawing;
  const { hue, chroma } = accent;
  const grounds = Object.entries(GROUNDS).map(([name, { l, c }]) => [
    name,
    hexAt(l, c * chroma, hue),
  ]);
  const character = hexAt(CHARACTER.l, CHARACTER.c, (hue + COMPANION_TURN) % 360);
  return { character, ...Object.fromEntries(grounds) };
}

function drawingVars(accent: Accent | undefined) {
  return Object.fromEntries(
    Object.entries(drawingColours(accent)).map(([name, hex]) => [`--color-drawing-${name}`, hex]),
  );
}

function todayShapes() {
  return Object.fromEntries(
    KIND_ORDER.map((kind) => [`--shape-${kindShapes[kind]}`, shapes[kindShapes[kind]]]),
  );
}

function shapesOf(look: Look) {
  if (look.softness === undefined) return todayShapes();
  return shapeVars(look.shapes, SOFTNESS[look.softness]);
}

export function colourVars(look: Look): Record<string, string> {
  return {
    ...rampVars("accent", accentRamp(look.accent)),
    ...rampVars("neutral", neutralRamp(look.neutralHue)),
    ...drawingVars(look.accent),
  };
}

export function lookVars(look: Look): Record<string, string> {
  return {
    ...colourVars(look),
    "--radius-scale": String(look.radius),
    "--font-display": look.display ?? font.family.display,
    ...shapesOf(look),
  };
}
