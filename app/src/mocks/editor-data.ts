import { copy } from "@/content/index.ts";
import type { KindName } from "@/lib/notes/kinds.ts";
import { addDays, todayIso } from "@/lib/notes/model.ts";
import type { PriorityPick } from "@/lib/notes/priority.ts";

export type EditorKind = "person" | "journal" | "recording" | "goal" | "todo" | "note";
export type EditorLayout = "rows" | "tiles";
export type FieldId = "when" | "link" | "priority" | "tags" | "why";

export interface EditorValues {
  when?: string;
  link?: { title: string; type?: string };
  priority?: PriorityPick;
  tags?: string[];
  why?: string;
}

export interface EditorTarget {
  title: string;
  done: boolean;
}

export interface EditorSample {
  kind: EditorKind;
  editor: "page" | "sheet";
  shape: KindName;
  kindLabel: string;
  title: string;
  body: string;
  hint: string;
  fields: FieldId[];
  values: EditorValues;
  targets?: EditorTarget[];
  audio?: string;
}

export const EDITOR_WORDS = {
  scenario: "Kind",
  page: "E1 · Page editor for people, journals and goals",
  sheet: "E2 · Edit sheet for to-dos and notes",
  tiles: "E4 · Page editor with properties in 2 columns",
  properties: "Properties",
  linkedTo: "Linked to",
  addTags: "Add tags",
  opensFrom: "Tap the row to open the editor.",
  saved: (title: string) => `Saved to ${title}`,
  the: (kind: string) => `the ${kind.toLowerCase()}`,
};

export const PAGE_KINDS = [
  { value: "person", label: "Person" },
  { value: "journal", label: "Journal" },
  { value: "recording", label: "Recording" },
  { value: "goal", label: "Goal" },
] satisfies { value: EditorKind; label: string }[];

export const ALL_KINDS = [
  ...PAGE_KINDS,
  { value: "todo", label: "To-do" },
  { value: "note", label: "Note" },
] satisfies { value: EditorKind; label: string }[];

const MIKA = { title: "Mika Laine", type: "Person" };

export const SAMPLES: Record<EditorKind, EditorSample> = {
  person: {
    kind: "person",
    editor: "page",
    shape: "person",
    kindLabel: "Person",
    title: MIKA.title,
    hint: "Write about Mika",
    body: "Mika likes the **early** swim at the rec centre.\n\n- Allergic to cashews\n- Wants to switch to the clinic near the school\n\nAsk about the piano recital in January.",
    fields: ["link", "tags"],
    values: { link: { title: "Laine family", type: "Group" }, tags: ["family"] },
  },
  journal: {
    kind: "journal",
    editor: "page",
    shape: "journal",
    kindLabel: "Journal",
    title: "Walk after the dentist",
    hint: "Write what happened",
    body: "Walked home with Mika after the dentist. She wants to switch to the clinic near the school.\n\nI felt calm today, better than last week. Maybe the _morning walks_ are working.",
    fields: ["when", "link", "tags"],
    values: { when: addDays(todayIso(), -3), link: MIKA, tags: ["walks", "health"] },
  },
  recording: {
    kind: "recording",
    editor: "page",
    shape: "journal",
    kindLabel: copy.voice.spokenKicker,
    title: "Kitchen plans on the drive home",
    hint: "Write what you said",
    body: "The tile store has the green one in stock, so I think we go with that. The installer can start the week after New Year.\n\nI still need to measure the wall behind the stove before I order.",
    fields: ["when", "link", "tags"],
    values: {
      when: addDays(todayIso(), -1),
      link: { title: "Kitchen reno", type: "Project" },
      tags: ["home"],
    },
    audio: "journal/kitchen-plans.md",
  },
  goal: {
    kind: "goal",
    editor: "page",
    shape: "goal",
    kindLabel: "Goal",
    title: "Run a 10 km race",
    hint: "Write about this goal",
    body: "Train three times a week. Long run on Sunday with the club.",
    fields: ["when", "link", "why"],
    values: {
      when: addDays(todayIso(), 135),
      link: { title: "Health", type: "Area" },
      why: "I want energy to keep up with the kids.",
    },
    targets: [
      { title: "Run 5 km without a stop", done: true },
      { title: "Run 8 km in under an hour", done: false },
      { title: "Sign up for the May race", done: false },
    ],
  },
  todo: {
    kind: "todo",
    editor: "sheet",
    shape: "todo",
    kindLabel: "To-do",
    title: "Call the clinic about new patients",
    hint: "Add details",
    body: "Ask if they take Mika on Mondays. Number is on the school letter.",
    fields: ["when", "link", "priority", "tags"],
    values: { when: addDays(todayIso(), 3), link: MIKA, priority: "high", tags: ["health"] },
  },
  note: {
    kind: "note",
    editor: "sheet",
    shape: "note",
    kindLabel: "Note",
    title: "Pool hours over the holidays",
    hint: "Write a note",
    body: "Open from 7 to 2 on weekdays. The early swim starts again on January 5.",
    fields: ["link", "tags"],
    values: { link: { title: "Rec centre", type: "Place" }, tags: ["family", "health"] },
  },
};
