import type { StoredNote } from "@/lib/notes/model.ts";

export const LAYOUT_WORDS = {
  compare: "Compare",
  views: [
    { value: "today", label: "Today" },
    { value: "new", label: "New" },
  ],
  again: "Show the toast again",
  m1: "M1: the toast sits above Skip",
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
