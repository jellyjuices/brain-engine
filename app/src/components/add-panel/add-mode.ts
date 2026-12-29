export type Mode = "closed" | "open" | "todo" | "journal" | "note";

export function isEditing(mode: Mode): boolean {
  return mode === "todo" || mode === "journal" || mode === "note";
}
