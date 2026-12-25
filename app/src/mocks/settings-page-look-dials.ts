export interface LookChoices {
  colour: string;
  grey: string;
  mode: string;
  mark: string;
  set: string;
  softness: string;
  corners: string;
  font: string;
}

export type LookDial = keyof LookChoices;

interface LookOption {
  id: string;
  title: string;
}

export const DIALS: Record<LookDial, { title: string; options: LookOption[] }> = {
  colour: {
    title: "Main colour",
    options: [
      { id: "seafoam", title: "Seafoam" },
      { id: "tomato", title: "Tomato" },
      { id: "lilac", title: "Lilac" },
      { id: "amber", title: "Amber" },
      { id: "aqua", title: "Aqua" },
    ],
  },
  grey: {
    title: "Grey",
    options: [
      { id: "green", title: "Green grey" },
      { id: "cool", title: "Cool grey" },
      { id: "lilac", title: "Lilac grey" },
      { id: "blue", title: "Blue grey" },
      { id: "fog", title: "Fog grey" },
    ],
  },
  mode: {
    title: "Light or dark",
    options: [
      { id: "auto", title: "Same as this device" },
      { id: "light", title: "Light" },
      { id: "dark", title: "Dark" },
    ],
  },
  mark: {
    title: "Mark",
    options: [
      { id: "lobes", title: "Brain" },
      { id: "letter", title: "First letter" },
      { id: "dot", title: "Dot" },
    ],
  },
  set: {
    title: "Shape set",
    options: [
      { id: "today", title: "Stones" },
      { id: "polygons", title: "Keys" },
      { id: "stars", title: "Burrs" },
    ],
  },
  softness: {
    title: "Shape softness",
    options: [
      { id: "cut", title: "Sharp" },
      { id: "firm", title: "Firm" },
      { id: "soft", title: "Soft" },
      { id: "plush", title: "Very soft" },
    ],
  },
  corners: {
    title: "Corners",
    options: [
      { id: "sharp", title: "Sharp" },
      { id: "small", title: "Small" },
      { id: "normal", title: "Normal" },
      { id: "large", title: "Large" },
      { id: "full", title: "Very large" },
    ],
  },
  font: {
    title: "Title font",
    options: [
      { id: "librarian", title: "Librarian" },
      { id: "receipt", title: "Till receipt" },
      { id: "fridge", title: "Fridge letters" },
      { id: "manual", title: "Car manual" },
    ],
  },
};
