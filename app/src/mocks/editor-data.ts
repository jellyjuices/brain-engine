import { copy } from "@/content/index.ts";
import type { KindName } from "@/lib/notes/kinds.ts";
import { addDays, todayIso } from "@/lib/notes/model.ts";
import type { PriorityPick } from "@/lib/notes/priority.ts";
import type { TargetDraft } from "@/lib/notes/target-draft.ts";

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

export interface SheetDraft {
  title: string;
  text: string;
  values: EditorValues;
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
  todos?: SheetDraft[];
  targets?: TargetDraft[];
  audio?: string;
}

export const EDITOR_WORDS = {
  scenario: "Kind",
  page: "E1 · Page editor for people, journals and goals",
  sheet: "E2 · Edit sheet for to-dos and notes",
  properties: "Properties",
  linkedTo: "Linked to",
  addTags: "Add tags",
  transcript: "Transcript",
  opensFrom: "Tap the row to open the editor.",
  edit: (title: string) => `Edit ${title}`,
  saved: (title: string) => `Saved to ${title}`,
  the: (kind: string) => `the ${kind.toLowerCase()}`,
};

export const KINDS = [
  { value: "person", label: "Person" },
  { value: "journal", label: "Journal" },
  { value: "recording", label: "Recording" },
  { value: "goal", label: "Goal" },
  { value: "todo", label: "To-do" },
  { value: "note", label: "Note" },
] satisfies { value: EditorKind; label: string }[];

const MIKA = { title: "Mika Laine", type: "Person" };
const RACE = { title: "Run a 10 km race", type: "Goal" };

export const SAMPLES: Record<EditorKind, EditorSample> = {
  person: {
    kind: "person",
    editor: "page",
    shape: "person",
    kindLabel: "Person",
    title: MIKA.title,
    hint: "Write about Mika",
    body: "Mika likes the **early** swim at the rec centre.\n\n- Allergic to cashews\n- Wants to switch to the clinic near the school\n\nAsk about the piano recital in January.\n\n#family",
    fields: ["link"],
    values: { link: { title: "Laine family", type: "Group" } },
  },
  journal: {
    kind: "journal",
    editor: "page",
    shape: "journal",
    kindLabel: "Journal",
    title: "Walk after the dentist",
    hint: "Write what happened",
    body: "Walked home with Mika after the dentist. She wants to switch to the clinic near the school.\n\nI felt calm today, better than last week. Maybe the _morning walks_ are working. #walks #health",
    fields: ["when", "link"],
    values: { when: addDays(todayIso(), -3), link: MIKA },
  },
  recording: {
    kind: "recording",
    editor: "page",
    shape: "journal",
    kindLabel: copy.voice.spokenKicker,
    title: "Kitchen plans on the drive home",
    hint: "Write what you said",
    body: "The tile store has the green one in stock, so I think we go with that. The installer can start the week after New Year.\n\nI still need to measure the wall behind the stove before I order. #home",
    fields: ["when", "link"],
    values: { when: addDays(todayIso(), -1), link: { title: "Kitchen reno", type: "Project" } },
    audio: "journal/kitchen-plans.md",
  },
  goal: {
    kind: "goal",
    editor: "page",
    shape: "goal",
    kindLabel: "Goal",
    title: RACE.title,
    hint: "Write about this goal",
    body: "Train three times a week. Long run on Sunday with the club. #health",
    fields: ["when", "link", "why"],
    values: {
      when: addDays(todayIso(), 135),
      link: { title: "Health", type: "Area" },
      why: "I want energy to keep up with the kids.",
    },
    todos: [
      {
        title: "Buy running shoes #money",
        text: "The store near the rec centre has a sale until Sunday.",
        values: { when: addDays(todayIso(), 2), link: RACE, priority: "high" },
      },
      {
        title: "Ask the club about the Sunday route",
        text: "",
        values: { when: addDays(todayIso(), 5), link: RACE },
      },
    ],
    targets: [
      { text: "Run 8 km in under an hour", was: "Run 8 km in under an hour", rows: [] },
      {
        text: "Sign up for the May race",
        was: "Sign up for the May race",
        rows: [
          { id: "start-time", text: "Pick a start time", was: "Pick a start time" },
          { id: "fee", text: "Pay the fee", was: "Pay the fee" },
        ],
      },
    ],
  },
  todo: {
    kind: "todo",
    editor: "sheet",
    shape: "todo",
    kindLabel: "To-do",
    title: "Call the clinic about new patients #health",
    hint: "Add details",
    body: "Ask if they take Mika on Mondays. Number is on the school letter.",
    fields: ["when", "link", "priority"],
    values: { when: addDays(todayIso(), 3), link: MIKA, priority: "high" },
  },
  note: {
    kind: "note",
    editor: "sheet",
    shape: "note",
    kindLabel: "Note",
    title: "Pool hours over the holidays",
    hint: "Write a note",
    body: "Open from 7 to 2 on weekdays. The early swim starts again on January 5. #family #health",
    fields: ["link"],
    values: { link: { title: "Rec centre", type: "Place" } },
  },
};
