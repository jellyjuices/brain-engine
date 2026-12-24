import type { StoredNote } from "@/lib/notes/model.ts";

export const LAYOUT_WORDS = {
  compare: "Compare",
  views: [
    { value: "today", label: "Today" },
    { value: "new", label: "New" },
  ],
  pageSwitch: "Page",
  pages: [
    { value: "goals", label: "Goals" },
    { value: "todos", label: "To-dos" },
  ],
  again: "Show the toast again",
  m1: "M1: the toast sits above Skip",
  n1: "N1: Save comes down to the box",
  n2: "N2: the box opens beside Save",
  p1: "P1: the glow reaches the screen corner",
  q1: "Q1: Goals is as wide as the other pages",
  q2: "Q2: all pages use the Goals width",
  r1: "R1: space between Resource and Add",
};

function note(path: string, type: string, title: string): StoredNote {
  return {
    path,
    type,
    title,
    description: "",
    tags: [],
    status: "active",
    modified: "2026-12-20",
    meta: {},
    body: "",
    hash: path,
  };
}

export const BUILT = note("people/priya.md", "Person", "Priya Raman");

export const NOTES = [
  BUILT,
  note("places/library.md", "Place", "Elm Street Library"),
  note("subjects/choir.md", "Subject", "Choir"),
  note("subjects/garden.md", "Subject", "Community garden"),
];

export const TODO_ROWS = [
  { title: "Get three paint samples from the store on the corner", sub: "Home" },
  { title: "Renew the library card", sub: "Read more" },
  { title: "Wash the blackout curtains", sub: "Sleep well" },
  { title: "Buy a lifting belt", sub: "Squat more" },
];
