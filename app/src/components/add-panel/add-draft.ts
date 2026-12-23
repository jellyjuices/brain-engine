export interface AddDraft {
  text: string;
  tags: string[];
  goal?: string;
}

const BOXES: Record<string, string> = {
  todo: "add-todo",
  journal: "add-journal",
  note: "add-note",
};

function hashOf(text: string): string {
  let h = 0;
  for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

function qualifier(place: string): string {
  const slug = place
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 16);
  return [slug, hashOf(place)].filter(Boolean).join("-");
}

export function addDraftId(
  mode: string,
  place: string | undefined,
  prefilled: boolean,
): string | null {
  const base = BOXES[mode];
  if (!base) return null;
  return [base, place && qualifier(place), prefilled && "ask"].filter(Boolean).join("-");
}

export function toRemote(draft: AddDraft): Record<string, unknown> {
  return { text: draft.text, tags: draft.tags, ...(draft.goal && { goal: draft.goal }) };
}

export function asAddDraft(kept: Partial<AddDraft> | null): AddDraft | null {
  if (!kept || typeof kept.text !== "string" || !kept.text.trim()) return null;
  const tags = Array.isArray(kept.tags) ? kept.tags : [];
  return { text: kept.text, tags, ...(typeof kept.goal === "string" && { goal: kept.goal }) };
}
