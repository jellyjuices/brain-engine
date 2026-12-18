import {
  CalendarBlankIcon,
  FlagIcon,
  HashIcon,
  LightbulbIcon,
  UserIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import type { KindName } from "@/lib/notes/kinds.ts";

export type EditorKind = "note" | "todo" | "journal" | "goal";

export interface EditorField {
  id: "when" | "about" | "priority" | "tags" | "why";
  label: string;
  value: string;
  icon: PhosphorIcon;
  options: string[];
}

export interface EditorSample {
  kind: EditorKind;
  shape: KindName;
  kindLabel: string;
  title: string;
  body: string;
  hint: string;
  fields: EditorField[];
  targets?: { title: string; done: boolean }[];
}

export const EDITOR_WORDS = {
  scenario: "Open in the editor",
  kinds: [
    { value: "note", label: "Note" },
    { value: "todo", label: "To-do" },
    { value: "journal", label: "Journal" },
    { value: "goal", label: "Goal" },
  ],
  e1: "E1 · One editor page",
  e2: "E2 · One edit sheet",
  e3: "E3 · Edit in place",
  details: "Details",
  targets: "Targets",
  save: "Save",
  undo: "Undo",
  keepEditing: "Keep editing",
  leave: "Leave without saving",
  leaveTitle: (title: string) => `Leave ${title} without saving?`,
  leaveSub: "Your changes are not saved yet.",
  pick: (label: string) => `Pick ${label}`,
  opensFrom: "Tap a row to open it",
  saved: (title: string) => `Saved to ${title}`,
  tapToEdit: "Tap any line to change it.",
};

const WHEN = ["Today", "Tomorrow", "Mon, Dec 22", "Someday"];
const ABOUT = ["Mika Laine", "Kitchen reno", "Health"];
const PRIORITY = ["High", "Normal", "Low"];
const TAGS = ["#health", "#family", "#money"];

function field(id: EditorField["id"], value: string): EditorField {
  const look = {
    when: { label: "When", icon: CalendarBlankIcon, options: WHEN },
    about: { label: "About what", icon: UserIcon, options: ABOUT },
    priority: { label: "Priority", icon: FlagIcon, options: PRIORITY },
    tags: { label: "Tags", icon: HashIcon, options: TAGS },
    why: { label: "Why", icon: LightbulbIcon, options: [value] },
  }[id];
  return { id, value, ...look };
}

export const SAMPLES: Record<EditorKind, EditorSample> = {
  note: {
    kind: "note",
    shape: "person",
    kindLabel: "Person",
    title: "Mika Laine",
    hint: "Write about Mika",
    body: "Mika likes the **early** swim at the rec centre.\n\n- Allergic to cashews\n- Wants to switch to the clinic near the school\n\nAsk about the piano recital in January.",
    fields: [field("tags", "#family")],
  },
  todo: {
    kind: "todo",
    shape: "todo",
    kindLabel: "To-do",
    title: "Call the clinic about new patients",
    hint: "Add details",
    body: "Ask if they take Mika on Mondays. Number is on the school letter.",
    fields: [
      field("when", "Mon, Dec 22"),
      field("about", "Mika Laine"),
      field("priority", "High"),
      field("tags", "#health"),
    ],
  },
  journal: {
    kind: "journal",
    shape: "journal",
    kindLabel: "Journal",
    title: "Walk after the dentist",
    hint: "Write what happened",
    body: "Walked home with Mika after the dentist. She wants to switch to the clinic near the school.\n\nI felt calm today, better than last week. Maybe the _morning walks_ are working.",
    fields: [field("when", "Wed, Dec 10"), field("about", "Mika Laine")],
  },
  goal: {
    kind: "goal",
    shape: "goal",
    kindLabel: "Goal",
    title: "Run a 10 km race",
    hint: "Write about this goal",
    body: "Train three times a week. Long run on Sunday with the club.",
    fields: [
      field("why", "I want energy to keep up with the kids."),
      field("when", "Next spring"),
      field("about", "Health"),
    ],
    targets: [
      { title: "Run 5 km without a stop", done: true },
      { title: "Run 8 km in under an hour", done: false },
      { title: "Sign up for the May race", done: false },
    ],
  },
};
