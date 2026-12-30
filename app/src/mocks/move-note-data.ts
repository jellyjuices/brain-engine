import type { StoredNote } from "@/lib/notes/model.ts";
import type { BrainItemRow } from "@/screens/brain/brain-items.tsx";
import type { Folder } from "@/screens/brain/folders.ts";

export const SUBJECT_FOLDERS = [
  "people",
  "places",
  "projects",
  "topics",
  "things",
  "groups",
  "areas",
] as const satisfies readonly Folder[];

export type SubjectFolder = (typeof SUBJECT_FOLDERS)[number];

const TYPES: Record<SubjectFolder, string> = {
  people: "Person",
  places: "Place",
  projects: "Project",
  topics: "Topic",
  things: "Thing",
  groups: "Group",
  areas: "Area",
};

export const START_FOLDER: SubjectFolder = "things";

function note(path: string, type: string, title: string, body: string): StoredNote {
  return {
    path,
    type,
    title,
    description: "",
    tags: [],
    status: "active",
    modified: "2026-12-18",
    meta: {},
    body,
    hash: path,
  };
}

export function movedNote(folder: SubjectFolder): StoredNote {
  return {
    ...note(
      `${folder}/rec-centre.md`,
      TYPES[folder],
      "Rec centre",
      "Pool, sauna and the quiet café. The pool opens at 6 in the morning.\n\nThe lockers take a coin.",
    ),
    description: "Where the swim club meets",
  };
}

export function linkingNotes(folder: SubjectFolder): StoredNote[] {
  const link = `[Rec centre](../${folder}/rec-centre.md)`;
  return [
    note("people/mika-laine.md", "Person", "Mika Laine", `- Swims at the ${link}`),
    note("groups/swim-club.md", "Group", "Swim club", `- Meets at the ${link}`),
    note("topics/cold-water.md", "Topic", "Cold water", `- The ${link} has a cold pool`),
  ];
}

export const OTHER_ITEMS: Record<SubjectFolder, BrainItemRow[]> = {
  people: [
    { title: "Ines Okafor", sub: "Neighbour. Lends tools and plants tomatoes", open: 1 },
    { title: "Mika Laine", sub: "Friend from the swim club" },
  ],
  places: [{ title: "Allotment", sub: "Plot 14, behind the library" }],
  projects: [{ title: "Kitchen reno", sub: "New counters and a deeper sink", open: 5 }],
  topics: [{ title: "Cold water", sub: "How to start and when to stop" }],
  things: [{ title: "Old van", sub: "Needs new tires before spring", open: 1 }],
  groups: [{ title: "Swim club", sub: "Saturday mornings" }],
  areas: [{ title: "Health", sub: "Sleep, food and check-ups", open: 2 }],
};
