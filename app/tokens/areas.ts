import { lchToSrgb, toHex } from "./oklch.ts";

export type AreaKey = { hue: number; chroma?: number; bright?: boolean; label: string };

export const areaKeys: Record<string, AreaKey> = {
  health: { hue: 25, label: "Health" },
  "rest-and-fun": { hue: 55, label: "Rest and fun" },
  home: { hue: 85, bright: true, label: "Home" },
  money: { hue: 115, bright: true, label: "Money" },
  fitness: { hue: 145, bright: true, label: "Fitness" },
  "personal-projects": { hue: 175, label: "Personal projects" },
  "client-work": { hue: 210, label: "Client work" },
  career: { hue: 240, label: "Career" },
  "business-admin": { hue: 270, label: "Business admin" },
  "life-admin": { hue: 300, label: "Life admin" },
  relationships: { hue: 328, label: "Relationships" },
  "love-life": { hue: 355, label: "Love life" },
  "sense-of-self": { hue: 10, label: "Sense of self" },
  general: { hue: 190, chroma: 0.5, label: "General" },
};

type Tone = { l: number; c: number };

export const AREA_TONES = {
  "accent-light": { l: 0.58, c: 0.22 },
  "accent-dark": { l: 0.74, c: 0.18 },
  "contrast-light": { l: 0.86, c: 0.1 },
  "contrast-dark": { l: 0.5, c: 0.14 },
} satisfies Record<string, Tone>;

export type AreaTone = keyof typeof AREA_TONES;

const BRIGHT_ACCENT_LIGHT = 0.7;
export const BRIGHT_MIN = { accent: 2.2, ring: 1.8 };

const areaPair = ({ hue, chroma: scale = 1, bright }: AreaKey) =>
  Object.fromEntries(
    Object.entries(AREA_TONES).map(([name, { l, c }]) => [
      name,
      toHex(
        lchToSrgb({
          l: bright && name === "accent-light" ? BRIGHT_ACCENT_LIGHT : l,
          c: c * scale,
          h: hue,
        }),
      ),
    ]),
  ) as Record<AreaTone, string>;

export const areaColours = Object.fromEntries(
  Object.entries(areaKeys).map(([slug, key]) => [slug, areaPair(key)]),
);

export const areaSlugs = Object.keys(areaKeys);
