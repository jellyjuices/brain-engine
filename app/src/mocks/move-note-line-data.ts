import { toStored, type StoredNote } from "@/lib/notes/model.ts";

function subject(path: string, type: string, title: string, description: string, lines: string[]) {
  return toStored({
    path,
    type,
    title,
    description,
    body: ["# Notes", "", ...lines].join("\n"),
  });
}

export const MOVE_LINE_START = "people/kevin.md";

export const MOVE_LINE_NOTES: StoredNote[] = [
  subject(MOVE_LINE_START, "Person", "Kevin", "Lives two doors down.", [
    "- 2026-12-27 · is bad",
    "- 2026-11-02 · Works at the print shop on Elm Street.",
    "- 2026-10-14 · feeling · I like him but he talks over people · about meetings",
  ]),
  subject("things/kevin.md", "Thing", "Kevin", "The old blue van.", [
    "- 2026-09-06 · The winter tires are in the garage.",
  ]),
  subject("people/sam-lee.md", "Person", "Sam Lee", "Borrows the van on weekends.", [
    "- 2026-12-21 · Kevin will not start in the cold.",
    "- 2026-08-30 · Likes the early ferry.",
  ]),
  subject("places/garage.md", "Place", "Garage", "Behind the house.", []),
  subject("topics/cycling.md", "Topic", "Cycling", "Rides and repairs.", []),
];
