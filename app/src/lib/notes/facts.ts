import { resolveLink, todayIso, type StoredNote } from "./model.ts";
import { copy } from "@/content/index.ts";
import { kinRole, kinWord } from "@shared/kin/index.ts";
import { splitRelationLine } from "@shared/relations/index.ts";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : v instanceof Date ? v.toISOString().slice(0, 10) : "";
}
export function sentence(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
}

export function daysTo(iso: string): number {
  return Math.round(
    (new Date(`${iso}T12:00:00`).getTime() - new Date(`${todayIso()}T12:00:00`).getTime()) /
      86_400_000,
  );
}

export function relative(n: number): string {
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  if (n > 0)
    return n < 14
      ? `in ${n} days`
      : n < 60
        ? `in ${Math.round(n / 7)} weeks`
        : `in ${Math.round(n / 30)} months`;
  const m = -n;
  return m < 14
    ? `${m} days ago`
    : m < 60
      ? `${Math.round(m / 7)} weeks ago`
      : `${Math.round(m / 30)} months ago`;
}

export function birthdayFact(
  raw: string,
  today = todayIso(),
): { main: string; sub: string } | null {
  const m = /^(\d{4}|-)-?(\d{2})-(\d{2})/.exec(raw);
  if (!m) return null;
  const year = m[1] === "-" ? undefined : Number(m[1]);
  const month = Number(m[2]),
    day = Number(m[3]);
  if (!MONTHS[month - 1]) return null;
  const ty = Number(today.slice(0, 4));
  const md = `${m[2]}-${m[3]}`;
  const thisYear = `${ty}-${md}`;
  const past = daysTo(thisYear);
  const nextYear = past < -7 ? ty + 1 : ty;
  const next = `${nextYear}-${md}`;
  const gap = daysTo(next);
  const age = year ? nextYear - year : undefined;
  const sub =
    gap === 0
      ? age
        ? copy.notes.turnsToday(age)
        : copy.common.today
      : gap < 0
        ? age
          ? copy.notes.turned(age, relative(gap))
          : relative(gap)
        : age
          ? `Turns ${age} ${relative(gap)}`
          : sentence(relative(gap));
  return { main: `${MONTHS[month - 1]} ${day}${year ? `, ${year}` : ""}`, sub };
}

type Partner = { name: string; path?: string; role: string };

function isPartner(word: string) {
  return kinRole(word) === "partner";
}

function partnerWord(notes: StoredNote[], path: string | undefined) {
  const other = path ? notes.find((n) => n.path === path) : undefined;
  return kinWord("partner", str(other?.meta.pronouns));
}

function peopleLines(body: string): string[] {
  const out: string[] = [];
  let section = "";
  for (const line of body.split("\n")) {
    const head = /^#\s+(.+)/.exec(line);
    if (head) section = head[1]!.trim();
    else if (section === "People") out.push(line);
  }
  return out;
}

const UNLINKED = /^-\s+([^[·][^·]*?)\s*·\s*([^·]+)/;

function namedIn(line: string): { name: string; link?: string; role?: string } | null {
  const linked = splitRelationLine(line);
  if (linked) return { name: linked.label, link: linked.link, role: linked.role };
  const plain = UNLINKED.exec(line.trim());
  return plain ? { name: plain[1]!, role: plain[2]!.trim() } : null;
}

function partnerFromLine(note: StoredNote, line: string, notes: StoredNote[]): Partner | null {
  const words = namedIn(line);
  if (!words?.role || !isPartner(words.role)) return null;
  const path = words.link ? (resolveLink(note.path, words.link) ?? undefined) : undefined;
  return { name: words.name.trim(), ...(path && { path }), role: partnerWord(notes, path) };
}

function namesAsPartner(other: StoredNote, target: string): boolean {
  return other.body.split("\n").some((line) => {
    const words = splitRelationLine(line);
    if (!words?.role || !isPartner(words.role)) return false;
    return resolveLink(other.path, words.link) === target;
  });
}

function partnerLinkingTo(note: StoredNote, notes: StoredNote[]): Partner | null {
  const other = notes.find(
    (x) => x.path !== note.path && x.type === "Person" && namesAsPartner(x, note.path),
  );
  if (!other) return null;
  return {
    name: str(other.meta.full_name) || other.title,
    path: other.path,
    role: kinWord("partner", str(other.meta.pronouns)),
  };
}

export function findPartner(note: StoredNote, notes: StoredNote[]): Partner | null {
  for (const line of peopleLines(note.body)) {
    const partner = partnerFromLine(note, line, notes);
    if (partner) return partner;
  }
  return partnerLinkingTo(note, notes);
}
