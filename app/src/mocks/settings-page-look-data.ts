import { colourVars, LOOKS, type Accent, type Look } from "../../tokens/look.ts";
import { DIALS, type LookChoices, type LookDial } from "./settings-page-look-dials.ts";

const ACCENTS: Record<string, Accent | undefined> = {
  seafoam: undefined,
  tomato: { hue: 32, chroma: 1.45 },
  lilac: { hue: 300, chroma: 0.75 },
  amber: { hue: 72, chroma: 1.4 },
  aqua: { hue: 205, chroma: 0.6 },
};
const GREYS: Record<string, number | undefined> = {
  green: undefined,
  cool: 235,
  lilac: 300,
  blue: 255,
  fog: 215,
};
const CORNERS: Record<string, number> = {
  sharp: 0.25,
  small: 0.5,
  normal: 1,
  large: 1.25,
  full: 1.5,
};
const FONTS: Record<string, string | undefined> = {
  librarian: undefined,
  fridge: '"Fredoka", sans-serif',
  receipt: '"Space Mono", monospace',
  manual: '"Barlow Condensed", sans-serif',
};

export const LOOK_WORDS = {
  title: "Look",
  hint: "Changes how your brain looks on all your devices, not how it works.",
  own: "Your own look",
  looks: "Looks",
  change: "Change one part",
  name: "Name",
  nameSheet: { title: "Name your brain", label: "Name", button: "Save name" },
  named: (name: string) => `Your brain is now ${name}`,
  colours: "Colours",
  coloursHint: "The main colour, the grey and the light or dark mode.",
  shapes: "Shapes",
  shapesHint: "Your mark, the shape behind each icon and the corners.",
  quiz: "Take the quiz again",
  quizHint: "Eight questions that pick a look for you",
};

const SHARED = { mode: "auto", mark: "lobes" };

export const LOOK_CHOICES: Record<string, LookChoices> = {
  seafoam: {
    ...SHARED,
    colour: "seafoam",
    grey: "green",
    set: "today",
    softness: "soft",
    corners: "normal",
    font: "librarian",
  },
  fridge: {
    ...SHARED,
    colour: "tomato",
    grey: "cool",
    set: "stars",
    softness: "plush",
    corners: "large",
    font: "fridge",
  },
  receipt: {
    ...SHARED,
    colour: "lilac",
    grey: "lilac",
    set: "polygons",
    softness: "cut",
    corners: "sharp",
    font: "receipt",
  },
  glovebox: {
    ...SHARED,
    colour: "amber",
    grey: "blue",
    set: "polygons",
    softness: "firm",
    corners: "small",
    font: "manual",
  },
  mirror: {
    ...SHARED,
    colour: "aqua",
    grey: "fog",
    set: "today",
    softness: "plush",
    corners: "full",
    font: "librarian",
  },
};

export const FIRST_LOOK = LOOK_CHOICES.seafoam!;

export function lookOf(choices: LookChoices): Look {
  const shared = {
    id: "own",
    name: LOOK_WORDS.own,
    why: "",
    accent: ACCENTS[choices.colour],
    neutralHue: GREYS[choices.grey],
    radius: CORNERS[choices.corners] ?? 1,
    display: FONTS[choices.font],
  };
  if (choices.set === "today" && choices.softness === "soft") return { ...shared, shapes: "today" };
  return {
    ...shared,
    shapes: choices.set as Exclude<Look["shapes"], undefined>,
    softness: choices.softness as NonNullable<Look["softness"]>,
  };
}

export function lookId(choices: LookChoices): string | undefined {
  const dials = Object.keys(DIALS).filter((dial) => !(dial in SHARED)) as LookDial[];
  return LOOKS.map(({ id }) => id).find((id) =>
    dials.every((dial) => LOOK_CHOICES[id]?.[dial] === choices[dial]),
  );
}

export function lookName(choices: LookChoices): string {
  const id = lookId(choices);
  return LOOKS.find((look) => look.id === id)?.name ?? LOOK_WORDS.own;
}

export function lookColour(choices: LookChoices): string {
  return colourVars(lookOf(choices))["--color-accent-500"]!;
}

export function dialTitle(dial: LookDial, choices: LookChoices): string {
  return DIALS[dial].options.find(({ id }) => id === choices[dial])!.title;
}
