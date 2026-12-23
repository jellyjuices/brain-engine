import { SEP } from "../../shared/line/index.ts";
import type { Note } from "../core/notes.ts";
import type { GroupItem } from "../interface/api-types-jobs.ts";
import { goalTitlesNotDone, openTodoTexts } from "./goal-lookup.ts";
import { listJobs } from "./store.ts";

type Match = "same" | "near" | "like";

const FILLER = new Set(
  "a about am an and are as at be been but by can could did do does for from get got had has have i im in is it its just me my of on or really rather so that the thing things this to too very was we were will with would you much only".split(" "),
);
const RANK: Record<Match, number> = { same: 3, near: 2, like: 1 };
const NEAR = 0.6;
const LIKE = 0.6;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DONE = /^\s*[-*]\s+\[x\]/i;

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w).replace(/e$/, "");

const words = (text: string) => new Set(plain(text).split(" ").filter((w) => w && !FILLER.has(w)).map(stem));

export function matchOf(a: string, b: string): Match | undefined {
  if (plain(a) === plain(b)) return "same";
  const [x, y] = [words(a), words(b)];
  const shared = [...x].filter((w) => y.has(w)).length;
  if (!shared) return undefined;
  if (shared === x.size && shared === y.size) return "same";
  if (shared / (x.size + y.size - shared) >= NEAR) return "near";
  return shared >= 2 && shared / Math.min(x.size, y.size) >= LIKE ? "like" : undefined;
}

interface Hit {
  match: Match;
  text: string;
}

function best(text: string, refs: readonly string[]): Hit | undefined {
  let top: Hit | undefined;
  for (const ref of refs) {
    const match = matchOf(text, ref);
    if (match && (!top || RANK[match] > RANK[top.match])) top = { match, text: ref };
  }
  return top;
}

export function linesOf(body: string): string[] {
  return body
    .split("\n")
    .filter((line) => !DONE.test(line))
    .flatMap((line) => line.replace(/^\s*(?:[-*]\s+(?:\[.\]\s+)?)?/, "").split(SEP))
    .map((part) => part.trim())
    .filter((part) => part && !DATE.test(part) && !part.startsWith("#"));
}

function pendingTexts(root: string, jobId: string): string[] {
  return listJobs(root)
    .filter((j) => j.id !== jobId && j.state === "done" && !j.closed)
    .flatMap((j) => (j.items ?? []).map((i) => i.text));
}

export interface Sifted {
  items: GroupItem[];
  dropped: number;
  repeats: number;
}

export interface InBrain {
  todos: readonly string[];
  goals: readonly string[];
}

const NOTHING: InBrain = { todos: [], goals: [] };

function knownIn(item: GroupItem, stored: (path: string) => readonly string[], brain: InBrain): Hit | undefined {
  if (item.kind === "goal_idea") return best(item.text, brain.goals);
  const places = [item.into, item.toward].filter((p): p is string => !!p);
  return places.length ? best(item.text, places.flatMap(stored)) : undefined;
}

export function siftItems(items: readonly GroupItem[], stored: (into: string) => readonly string[], pending: readonly string[], brain: InBrain = NOTHING): Sifted {
  const out: GroupItem[] = [];
  let dropped = 0;
  for (const item of items) {
    const batch = best(item.text, out.filter((i) => i.when === item.when).map((i) => i.text));
    const known = knownIn(item, stored, brain);
    if (batch?.match === "same" || batch?.match === "near" || known?.match === "same") {
      dropped++;
      continue;
    }
    const open = item.kind === "todo" ? best(item.text, brain.todos) : undefined;
    const elsewhere = open?.match === "like" ? undefined : open;
    const like = batch ?? known ?? elsewhere ?? best(item.text, pending);
    out.push(like ? { ...item, repeat: like.text } : item);
  }
  return { items: out, dropped, repeats: out.filter((i) => i.repeat).length };
}

export function withoutRepeats(root: string, jobId: string, notes: readonly Note[], items: readonly GroupItem[]): Sifted {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const lines = new Map<string, string[]>();
  const stored = (into: string) => {
    if (!lines.has(into)) lines.set(into, linesOf(byPath.get(into)?.body ?? ""));
    return lines.get(into)!;
  };
  return siftItems(items, stored, pendingTexts(root, jobId), { todos: openTodoTexts(notes), goals: goalTitlesNotDone(notes) });
}
