import { inlineParts } from "../line/index.ts";
import { extractLinks } from "../links/index.ts";
import { subjectsNamed } from "./names.ts";
import type { SortSubject } from "./types.ts";

export function personCalled<S extends SortSubject>(subjects: readonly S[], name: string): S | undefined {
  const want = name.trim().toLowerCase();
  if (!want) return undefined;
  const people = subjects.filter((s) => s.type === "Person");
  const only = (fits: (s: S) => boolean) => {
    const hits = people.filter(fits);
    return hits.length === 1 ? hits[0] : undefined;
  };
  return (
    only((s) => s.title.toLowerCase() === want) ??
    only((s) => s.title.toLowerCase().split(/\s+/)[0] === want) ??
    only((s) => s.path.replace(/^.*\/|\.md$/g, "") === want.replace(/\s+/g, "-"))
  );
}

export function subjectReferenced<S extends SortSubject>(subjects: readonly S[], text: string): S | undefined {
  const linked = extractLinks("inbox/new.md", text).map((path) => subjects.find((s) => s.path === path));
  const named = () => inlineParts(text).names.map((name) => personCalled(subjects, name) ?? subjectsNamed(subjects, name)[0]);
  return linked.find(Boolean) ?? named().find(Boolean);
}
