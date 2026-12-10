import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeAtomic } from "../src/core/files.ts";
import { LENSES } from "../src/intake/lenses.ts";

// Brings the mindset lens (stage 11) into a brain made before it existed.
// setup.sh never replaces files that are already there, so an older brain kept the old lens list.

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const TYPES = ".schema/types.yaml";
const RULES = ".claude/rules/lenses.md";
const AGENT_FILES = [".claude/skills/intake/stages.md", ".claude/skills/intake/SKILL.md"];

export interface MindsetChange {
  path: string;
  what: string;
}

export interface MindsetResult {
  changes: MindsetChange[];
  byHand: MindsetChange[];
  wrote: boolean;
}

interface Edit extends MindsetChange {
  text: string;
}

const starterText = (rel: string) => readFileSync(join(REPO, "starter", rel), "utf8");

function pastStarterTexts(rel: string): string[] {
  try {
    const git = (...args: string[]) => execFileSync("git", ["-C", REPO, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return git("log", "--format=%H", "--", `starter/${rel}`)
      .split("\n")
      .filter(Boolean)
      .map((h) => git("show", `${h}:starter/${rel}`));
  } catch {
    return [];
  }
}

function typesEdit(root: string): Edit | MindsetChange | undefined {
  const full = join(root, TYPES);
  if (!existsSync(full)) return;
  const text = readFileSync(full, "utf8");
  const m = /^lenses:\s*\[(.*)\]\s*$/m.exec(text);
  if (!m) return { path: TYPES, what: "no `lenses:` line found; add mindset to it by hand" };
  const have = m[1].split(",").map((s) => s.trim()).filter(Boolean);
  const missing = LENSES.map((l) => l.slug).filter((s) => !have.includes(s));
  if (!missing.length) return;
  const extra = have.filter((s) => !LENSES.some((l) => l.slug === s));
  const line = `lenses: [${[...LENSES.map((l) => l.slug), ...extra].join(", ")}]`;
  return { path: TYPES, what: `lens list gets ${missing.join(", ")}`, text: text.replace(m[0], line) };
}

function rulesEdit(root: string): Edit | MindsetChange | undefined {
  const full = join(root, RULES);
  if (!existsSync(full)) return;
  const text = readFileSync(full, "utf8");
  if (/^\| mindset \|/m.test(text)) return;
  const row = starterText(RULES).split("\n").find((l) => l.startsWith("| mindset |"));
  const lines = text.split("\n");
  const at = lines.findIndex((l) => /^\|[^|]*\bidentity\b[^|]*\|/.test(l));
  if (!row || at < 0) return { path: RULES, what: "no identity row to put the mindset row after; add it by hand" };
  lines.splice(at + 1, 0, row);
  return { path: RULES, what: "mindset row added after identity", text: lines.join("\n") };
}

function agentFileEdit(root: string, rel: string): Edit | MindsetChange | undefined {
  const full = join(root, rel);
  if (!existsSync(full)) return;
  const text = readFileSync(full, "utf8");
  const next = starterText(rel);
  if (text === next || /mindset/i.test(text)) return;
  if (!pastStarterTexts(rel).includes(text)) return { path: rel, what: "has your own edits, left as is; copy the mindset parts from the starter by hand" };
  return { path: rel, what: "matched an older starter copy, so it gets the new one", text: next };
}

export function migrateMindset(root: string, opts: { write?: boolean } = {}): MindsetResult {
  const found = [typesEdit(root), rulesEdit(root), ...AGENT_FILES.map((rel) => agentFileEdit(root, rel))].filter((x): x is Edit | MindsetChange => !!x);
  const edits = found.filter((x): x is Edit => "text" in x);
  const byHand = found.filter((x) => !("text" in x)).map(({ path, what }) => ({ path, what }));
  const changes = edits.map(({ path, what }) => ({ path, what }));
  if (!opts.write) return { changes, byHand, wrote: false };
  for (const e of edits) writeAtomic(join(root, e.path), e.text);
  return { changes, byHand, wrote: true };
}

export function runMindset(root: string, write: boolean, say: (s: string) => void): number {
  const r = migrateMindset(root, { write });
  if (!r.changes.length && !r.byHand.length) say("The mindset lens is already in this brain. Nothing to change.");
  for (const c of r.changes) say(`${c.path}: ${c.what}`);
  for (const c of r.byHand) say(`${c.path}: ${c.what}`);
  if (r.changes.length && !write) say("Dry run. Add --write to apply.");
  return 0;
}
