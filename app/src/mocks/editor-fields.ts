import {
  CalendarBlankIcon,
  HashIcon,
  LightbulbIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { longDate, toStored } from "@/lib/notes/model.ts";
import { hasPriorityMark, PRIORITY_ICON } from "@/lib/notes/priority.ts";
import { knownTags } from "@/lib/notes/tag-order.ts";
import { EDITOR_WORDS, type EditorValues, type FieldId } from "./editor-data.ts";

export const SAMPLE_NOTES = [
  { path: "people/mika-laine.md", type: "Person", title: "Mika Laine", tags: ["family"] },
  { path: "people/noor-haddad.md", type: "Person", title: "Noor Haddad", tags: ["work"] },
  { path: "groups/laine-family.md", type: "Group", title: "Laine family", tags: ["family"] },
  { path: "places/rec-centre.md", type: "Place", title: "Rec centre", tags: ["walks"] },
  { path: "projects/kitchen-reno.md", type: "Project", title: "Kitchen reno", tags: ["home"] },
  { path: "areas/health.md", type: "Area", title: "Health", tags: ["health"] },
  { path: "events/piano-recital.md", type: "Event", title: "Piano recital", tags: ["family"] },
  { path: "things/road-bike.md", type: "Thing", title: "Road bike", tags: ["money"] },
].map(toStored);

export const SAMPLE_TAGS = knownTags(SAMPLE_NOTES);

export interface FieldView {
  id: FieldId;
  label: string;
  value: string;
  icon: PhosphorIcon;
}

function whenWords(when: string | undefined) {
  if (!when) return copy.common.noDate;
  return when === "someday" ? copy.common.someday : longDate(when);
}

const VIEWS: Record<FieldId, (values: EditorValues) => Omit<FieldView, "id">> = {
  when: ({ when }) => ({
    label: copy.notes.when,
    value: whenWords(when),
    icon: CalendarBlankIcon,
  }),
  link: ({ link }) => ({
    label: EDITOR_WORDS.linkedTo,
    value: link?.title ?? "",
    icon: typeLook(link?.type).icon,
  }),
  priority: ({ priority = "normal" }) => ({
    label: copy.priority.title,
    value: copy.priority[priority],
    icon: PRIORITY_ICON,
  }),
  tags: ({ tags = [] }) => ({
    label: copy.notes.tagList,
    value: tags.join(", ") || EDITOR_WORDS.addTags,
    icon: HashIcon,
  }),
  why: ({ why = "" }) => ({ label: copy.goals.why, value: why, icon: LightbulbIcon }),
};

export function todoSub({ when, priority }: EditorValues): string {
  return [whenWords(when), hasPriorityMark(priority) && copy.priority[priority]]
    .filter(Boolean)
    .join(" · ");
}

export function fieldView(id: FieldId, values: EditorValues): FieldView {
  return { id, ...VIEWS[id](values) };
}
