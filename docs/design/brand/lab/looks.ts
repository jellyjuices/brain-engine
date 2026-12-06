import { SOFTNESS, shapeVars, type ShapeSet, type Softness } from "./shape-gen.ts";

export interface Look {
  id: string;
  name: string;
  why: string;
  accent?: { hue: number; chroma: number };
  neutralHue?: number;
  shapes: ShapeSet;
  softness: Softness;
  radius: number;
  display?: string;
}

export const LOOKS: Look[] = [
  {
    id: "seafoam",
    name: "Seafoam",
    why: "The app as it is today. Nothing changes.",
    shapes: "today",
    softness: "soft",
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
const RADIUS = { sm: 8, md: 16, lg: 20, xl: 26 };

export interface Dials {
  hue?: number;
  chroma?: number;
  neutralHue?: number;
  shapes: ShapeSet;
  softness: number;
  radius: number;
  display?: string;
}

export function dialsOf(look: Look): Dials {
  return {
    hue: look.accent?.hue,
    chroma: look.accent?.chroma,
    neutralHue: look.neutralHue,
    shapes: look.shapes,
    softness: SOFTNESS[look.softness],
    radius: look.radius,
    display: look.display,
  };
}

export function lookVars(d: Dials, exactShapes = false): Record<string, string> {
  const vars: Record<string, string> = {};
  if (d.hue !== undefined) {
    ACCENT_L.forEach((l, i) => {
      vars[`--color-seafoam-${(i + 1) * 100}`] = `oklch(${l} ${(ACCENT_C[i] * (d.chroma ?? 1)).toFixed(3)} ${d.hue})`;
    });
  }
  if (d.neutralHue !== undefined) {
    NEUTRAL_L.forEach((l, i) => {
      vars[`--color-neutral-${(i + 1) * 100}`] = `oklch(${l} 0.008 ${d.neutralHue})`;
    });
  }
  for (const [k, px] of Object.entries(RADIUS)) vars[`--radius-${k}`] = `${Math.round(px * d.radius)}px`;
  if (d.display) vars["--font-display"] = d.display;
  if (!exactShapes) Object.assign(vars, shapeVars(d.shapes, d.softness));
  return vars;
}

export function applyVars(el: HTMLElement, vars: Record<string, string>) {
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
}
