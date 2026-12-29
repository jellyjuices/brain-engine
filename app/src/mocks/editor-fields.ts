import { LightbulbIcon } from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { toStored } from "@/lib/notes/model.ts";
import { hasPriorityMark } from "@/lib/notes/priority.ts";
import { editProperty, whenWords, type Property } from "@/lib/notes/properties.ts";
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

export function todoSub({ when, priority }: EditorValues): string {
  return [whenWords(when), hasPriorityMark(priority) && copy.priority[priority]]
    .filter(Boolean)
    .join(" · ");
}

export function fieldView(id: FieldId, values: EditorValues): Property<FieldId> {
  if (id !== "why") return editProperty(id, values);
  return { id, label: copy.goals.why, value: values.why ?? "", icon: LightbulbIcon };
}
