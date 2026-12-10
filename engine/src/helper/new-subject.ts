import type { NewSubject } from "../../shared/groups/index.ts";

export const NEW = "new";
const NEW_TYPES = ["Topic", "Thing", "Project", "Person", "Place", "Group", "Event"];
const MAX_NAME = 80;

export const NEW_FIELDS = {
  new_name: { type: "string" },
  new_type: { type: "string", enum: NEW_TYPES },
};

export interface NewFields {
  into: string;
  new_name?: string;
  new_type?: string;
}

export const NEW_RULES = [
  "- Pick the most specific subject the item is about. A thing, topic, project, person, place or group beats an area. Use General only when the item is about nothing more specific.",
  `- When no listed subject fits, but the item is about a specific thing, topic, project, person, place, group or event, set "into" to "${NEW}". Then give "new_name", its short name in the owner's words, and "new_type", one of: ${NEW_TYPES.join(", ")}. Use one "new_name" for every item about the same new subject.`,
  '- Set "check" to true only when you are not sure which subject the item is about.',
];

function newOf(item: NewFields): NewSubject | undefined {
  const name = item.new_name?.replace(/\s+/g, " ").trim();
  if (item.into !== NEW || !name || name.length > MAX_NAME || !NEW_TYPES.includes(item.new_type ?? "")) return undefined;
  return { type: item.new_type!, name };
}

export const isNewOk = (item: NewFields) => !!newOf(item);

export function placeOf(item: NewFields): { into?: string; new?: NewSubject } {
  const fresh = newOf(item);
  return fresh ? { new: fresh } : { into: item.into };
}
