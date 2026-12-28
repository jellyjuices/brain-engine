import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import { loadAll, moveNote, slugify, writeNote } from "./files.ts";
import { changeFiles } from "./log.ts";
import { resolveLink } from "../../shared/links/index.ts";
import { typeOf, type Meta, type Note } from "./notes.ts";
import { parentSlug } from "./schema-kinds.ts";

const KEEP_TYPE = new Set(["Capture", "Journal", "Area", "Resource"]);
const KEEP_FOLDER = new Set(["me", "inbox", "journal", "areas", "resources", "sources", "threads"]);
const MD_LINK = /(\[[^\]]*\]\()([^)\s]+)(\))/g;

export interface NameMove {
  from: string;
  to: string;
}

export interface NameSkip extends NameMove {
  why: string;
}

export interface NamePlan {
  moves: NameMove[];
  skipped: NameSkip[];
}

const slugOfPath = (path: string) => posix.basename(path, ".md");

function wantedPath(n: Note): string | undefined {
  const title = typeof n.meta.title === "string" ? n.meta.title.trim() : "";
  if (!title || KEEP_TYPE.has(typeOf(n) ?? "") || KEEP_FOLDER.has(n.path.split("/")[0]!)) return undefined;
  const to = posix.join(posix.dirname(n.path), `${slugify(title)}.md`);
  return to === n.path ? undefined : to;
}

export function planFileNames(root: string, notes = loadAll(root)): NamePlan {
  const plan: NamePlan = { moves: [], skipped: [] };
  const taken = new Set(notes.map((n) => n.path));
  for (const n of [...notes].sort((a, b) => a.path.localeCompare(b.path))) {
    const to = wantedPath(n);
    if (!to) continue;
    if (taken.has(to) || existsSync(join(root, to))) plan.skipped.push({ from: n.path, to, why: `${to} is taken` });
    else {
      plan.moves.push({ from: n.path, to });
      taken.add(to);
    }
  }
  return plan;
}

function relink(notePath: string, body: string, moved: Map<string, string>): string {
  return body.replace(MD_LINK, (all, open: string, target: string, close: string) => {
    const to = moved.get(resolveLink(notePath, target) ?? "");
    if (!to) return all;
    const anchor = target.includes("#") ? target.slice(target.indexOf("#")) : "";
    return `${open}${posix.relative(posix.dirname(notePath), to)}${anchor}${close}`;
  });
}

function reparent(n: Note, moved: Map<string, string>, slugs: Map<string, string>): Meta {
  const now = parentSlug(n);
  const next = now && slugs.get(now);
  if (!next) return n.meta;
  const raw = String(n.meta.parent);
  return { ...n.meta, parent: raw.includes("](") ? relink(n.path, raw, moved) : next };
}

export function fixFileNames(root: string, write: boolean): NamePlan & { wrote: boolean; line: string } {
  const notes = loadAll(root);
  const plan = planFileNames(root, notes);
  const line = `${plan.moves.length} file names to change, ${plan.skipped.length} skipped`;
  if (!write || !plan.moves.length) return { ...plan, wrote: false, line };
  const moved = new Map(plan.moves.map((m) => [m.from, m.to]));
  const slugs = new Map(plan.moves.map((m) => [slugOfPath(m.from), slugOfPath(m.to)]));
  const edits = notes.flatMap((n) => {
    const body = relink(n.path, n.body, moved);
    const meta = reparent(n, moved, slugs);
    const to = moved.get(n.path) ?? n.path;
    return to !== n.path || body !== n.body || meta !== n.meta ? [{ n, to, meta, body }] : [];
  });
  const paths = edits.flatMap((e) => [e.n.path, e.to]);
  changeFiles(root, paths, `file names (${plan.moves.length} notes)`, () => {
    for (const e of edits) {
      if (e.to === e.n.path) writeNote(root, e.n.path, e.meta, e.body);
      else moveNote(root, e.n.path, e.to, e.meta, e.body);
    }
  });
  return { ...plan, wrote: true, line: `Changed ${plan.moves.length} file names · undo` };
}
