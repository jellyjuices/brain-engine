export const SUBJECT_TYPES = [
  "Person",
  "Group",
  "Place",
  "Thing",
  "Topic",
  "Project",
  "Area",
  "Event",
];

export const WAIT_ON_TYPES = ["Thing", "Topic", "Project", "Place", "Group", "Event"];

export function isPickable(n: { type?: string; path: string; meta: Record<string, unknown> }) {
  if (SUBJECT_TYPES.includes(n.type ?? "")) return true;
  return (
    n.type === "Lens" && /^me\/(?!profile\.md)[a-z]+\.md$/.test(n.path) && n.meta.privacy !== "skip"
  );
}
