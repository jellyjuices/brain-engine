import { type Note, titleOf, today, typeOf } from "../core/notes.ts";
import { parseWhen as parseWhenOn } from "../../shared/todos/index.ts";

export const parseWhen = (when: string, now = today()) => parseWhenOn(when, now);

export function personNamed(notes: Note[], name: string): Note | undefined {
  const want = name.trim().toLowerCase();
  if (!want) return undefined;
  const people = notes.filter((n) => typeOf(n) === "Person");
  const by = (fn: (n: Note) => boolean) => {
    const hits = people.filter(fn);
    return hits.length === 1 ? hits[0] : undefined;
  };
  return (
    by((n) => titleOf(n).toLowerCase() === want) ??
    by((n) => titleOf(n).toLowerCase().split(/\s+/)[0] === want) ??
    by((n) => n.path.replace(/^.*\/|\.md$/g, "") === want.replace(/\s+/g, "-"))
  );
}

export function subjectTitled(notes: Note[], title: string): Note | undefined {
  const want = title.trim().toLowerCase();
  const hits = notes.filter((n) => !["Person", "Capture", "Lens", "Journal", "Area"].includes(typeOf(n) ?? "") && !n.path.startsWith(".") && titleOf(n).toLowerCase() === want);
  return hits.length === 1 ? hits[0] : undefined;
}
