import { kinRole, kinWord, type KinRole } from "../../shared/kin/index.ts";
import { resolveLink } from "../../shared/links/index.ts";
import { relationParts } from "../../shared/relations/index.ts";
import type { SortSubject } from "../../shared/sort/index.ts";
import { type Note, str, typeOf } from "../core/notes.ts";

const MY_LINK = /\bmy\s+\[([^\]]+)\]\(([^)\s]+)\)/gi;
const DESCRIBED = /^(?:my|the owner's)\s+([a-z]+)\b/i;
const CASUAL: Partial<Record<KinRole, { he: string; she: string }>> = { parent: { he: "dad", she: "mom" } };

interface NamedLink {
  word: string;
  link: string;
}

function ownerLinks(note: Note): [string, KinRole][] {
  const said: NamedLink[] = [...note.body.matchAll(MY_LINK)].map(([, word, link]) => ({ word: word!, link: link! }));
  const listed: NamedLink[] = note.body.split("\n").flatMap((line) => {
    const parts = relationParts(line);
    return parts?.role ? [{ word: parts.role, link: parts.link }] : [];
  });
  return [...said, ...listed].flatMap(({ word, link }): [string, KinRole][] => {
    const role = kinRole(word);
    const path = resolveLink(note.path, link);
    return role && path ? [[path, role]] : [];
  });
}

function describedRole(n: Note): KinRole | undefined {
  const word = DESCRIBED.exec(str(n.meta.description) ?? "")?.[1];
  return word ? kinRole(word) : undefined;
}

/** The owner's family: each Person note the owner calls "my mother", "my dad" and so on, by path. */
function ownerKin(notes: readonly Note[]): Map<string, KinRole> {
  const people = new Map(notes.filter((n) => typeOf(n) === "Person").map((n) => [n.path, n]));
  const kin = new Map<string, KinRole>();
  for (const n of notes.filter((note) => note.path.startsWith("me/")))
    for (const [path, role] of ownerLinks(n)) if (people.has(path) && !kin.has(path)) kin.set(path, role);
  for (const n of people.values()) {
    const role = describedRole(n);
    if (role && !kin.has(n.path)) kin.set(n.path, role);
  }
  return kin;
}

/** The words the owner may use for this person: "mother", "mom", "parent". */
function kinNames(role: KinRole, pronouns: unknown): string[] {
  const said = typeof pronouns === "string" ? pronouns : "";
  const gendered = kinWord(role, said);
  const casual = CASUAL[role];
  const key = gendered === kinWord(role, "he") ? "he" : gendered === kinWord(role, "she") ? "she" : undefined;
  return [...new Set([gendered, ...(casual && key ? [casual[key]] : []), kinWord(role, "they")])];
}

/** Adds the owner's kin words to each family member's aliases, so "my mother" names her. */
export function withKin(subjects: SortSubject[], notes: readonly Note[]): SortSubject[] {
  const kin = ownerKin(notes);
  if (!kin.size) return subjects;
  const pronouns = new Map(notes.map((n) => [n.path, n.meta.pronouns]));
  return subjects.map((s) => {
    const role = kin.get(s.path);
    return role ? { ...s, aliases: [...new Set([...s.aliases, ...kinNames(role, pronouns.get(s.path))])] } : s;
  });
}
