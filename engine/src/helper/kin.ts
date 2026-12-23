import { kinRole, kinWord, type KinRole } from "../../shared/kin/index.ts";
import type { SortSubject } from "../../shared/sort/index.ts";
import { resolveLink } from "../../shared/links/index.ts";
import { splitRelationLine } from "../../shared/relations/index.ts";
import { type Note, str, typeOf } from "../core/notes.ts";

const MY_LINK = /\bmy\s+\[([^\]]+)\]\(([^)\s]+)\)/gi;
const DESCRIBED = /^(?:my|the owner's)\s+([a-z]+)\b/i;
const CASUAL: Partial<Record<KinRole, { he: string; she: string }>> = { parent: { he: "dad", she: "mom" } };

const target = (from: string, link: string) => resolveLink(from, link) ?? undefined;

function ownerLinks(note: Note): [string, KinRole][] {
  const out: [string, KinRole][] = [];
  for (const [, word, link] of note.body.matchAll(MY_LINK)) {
    const role = kinRole(word!);
    const path = target(note.path, link!);
    if (role && path) out.push([path, role]);
  }
  for (const line of note.body.split("\n")) {
    const words = splitRelationLine(line);
    if (!words?.role) continue;
    const role = kinRole(words.role);
    const path = target(note.path, words.link);
    if (role && path) out.push([path, role]);
  }
  return out;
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
