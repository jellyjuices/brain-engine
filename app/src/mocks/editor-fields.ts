import { LightbulbIcon } from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { longDate, toStored } from "@/lib/notes/model.ts";
import { hasPriorityMark } from "@/lib/notes/priority.ts";
import {
  linkProperty,
  priorityProperty,
  whenProperty,
  type Property,
} from "@/lib/notes/properties.ts";
import type { EditorValues, FieldId } from "./editor-data.ts";

export const SAMPLE_NOTES = [
  { path: "people/mika-laine.md", type: "Person", title: "Mika Laine" },
  { path: "people/noor-haddad.md", type: "Person", title: "Noor Haddad" },
  { path: "groups/laine-family.md", type: "Group", title: "Laine family" },
  { path: "places/rec-centre.md", type: "Place", title: "Rec centre" },
  { path: "projects/kitchen-reno.md", type: "Project", title: "Kitchen reno" },
  { path: "areas/health.md", type: "Area", title: "Health" },
  { path: "events/piano-recital.md", type: "Event", title: "Piano recital" },
  { path: "things/road-bike.md", type: "Thing", title: "Road bike" },
].map(toStored);

function whenWords(when: string | undefined) {
  if (!when) return copy.common.noDate;
  return when === "someday" ? copy.common.someday : longDate(when);
}

const VIEWS: Record<FieldId, (values: EditorValues) => Property<FieldId>> = {
  when: ({ when }) => whenProperty(whenWords(when)),
  link: ({ link }) => linkProperty(link),
  priority: ({ priority }) => priorityProperty(priority),
  why: ({ why = "" }) => ({ id: "why", label: copy.goals.why, value: why, icon: LightbulbIcon }),
};

export function todoSub({ when, priority }: EditorValues): string {
  return [whenWords(when), hasPriorityMark(priority) && copy.priority[priority]]
    .filter(Boolean)
    .join(" · ");
}

export function fieldView(id: FieldId, values: EditorValues): Property<FieldId> {
  return VIEWS[id](values);
}
