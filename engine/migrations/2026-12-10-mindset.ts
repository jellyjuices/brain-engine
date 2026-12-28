import { createHash } from "node:crypto";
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
const SHIPPED_HASHES: Record<string, string[]> = {
  ".claude/skills/intake/stages.md": [
    "babe630eba3a5de5b972718334bc90c14ad3161adf2a25e59c7320b0f21d77e2",
    "7a674d316d25cd205f2f8c574315d680cd7f3fd5099c42ef0649ce9e50785cd7",
    "ad86077e68e6a40b5634b93ef36abe33221d2904065d4c571749a2ee694213eb",
    "873c56681c0dca1982e7d1edf51b6e5ce73884918911d5b8d08453224625f716",
    "3d1676d6f0a4d57b68a7a4ca965315d4a2d6e4c998928fa4784cca7dc581ad80",
    "a014875da8731e86f2fd163a68f857770e5402a97adf064d28461d0ad462aa9f",
    "c8be3098630d1c021941ec94695d41e1969d6aa278fe786a13d2d7c41cd428be",
  ],
  ".claude/skills/intake/SKILL.md": [
    "d5083b4ef159d7fa981bc087ed8e1749693fb64b125f9127fc00ef255c19535a",
    "31df5e6d7a433e306e3a3846d0accddbbc5ea7d6fea767a551a3c01fec92a620",
    "d042f392a5d303ac3e92c41c717fba56bb5c33d292b3753fd951da089ed2a55d",
    "935218f708b4bf9268804e29018e80affe2d8e79f075dc8695814c3e3af2c075",
    "ae9f2bd0205fb22f2a93377971576ce46a97087cc059b1a669427c89c37a3bd9",
    "70a4cd6f602b5d0d7964f44981df96bb30076019c4c7e55f473d6e151b665e78",
    "4aeb186037d4258d6941c6a00c16c4f266ce5b8d508a1813a730e88cab4764db",
    "cc47eb316e0e04fa229ed8d6e1c63f1653cc8f73f2b641a3f8f735106a15f2bb",
    "fca25a0c282f7a83a9dd8a704a1fc35e457a477dbbc35a0d9eace76ac329886b",
  ],
};
const AGENT_FILES = Object.keys(SHIPPED_HASHES);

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

export const isShippedText = (rel: string, text: string) => SHIPPED_HASHES[rel]?.includes(createHash("sha256").update(text).digest("hex")) ?? false;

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
  if (!isShippedText(rel, text)) return { path: rel, what: "has your own edits, left as is; copy the mindset parts from the starter by hand" };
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
