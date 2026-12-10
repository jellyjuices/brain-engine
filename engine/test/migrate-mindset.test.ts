import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { migrateMindset } from "../migrations/2026-12-10-mindset.ts";
import { makeBrain, REPO, STARTER } from "./fixture.ts";

const OLD = "7b66c95a";

function put(root: string, rel: string, text: string) {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
}

const read = (root: string, rel: string) => readFileSync(join(root, rel), "utf8");
const oldStarter = (rel: string) => execFileSync("git", ["-C", join(REPO, ".."), "show", `${OLD}:starter/${rel}`], { encoding: "utf8" });

function oldBrain(): string {
  const root = makeBrain();
  const types = read(root, ".schema/types.yaml").replace(/^lenses: .*$/m, "lenses: [now, day, people, values, wellbeing, story, identity, future, profile, dreams]");
  put(root, ".schema/types.yaml", `# my own line\n${types}`);
  put(root, ".claude/rules/lenses.md", read(STARTER, ".claude/rules/lenses.md").replace(/^\| mindset \|.*\n/m, ""));
  put(root, ".claude/skills/intake/stages.md", oldStarter(".claude/skills/intake/stages.md"));
  put(root, ".claude/skills/intake/SKILL.md", "my own intake skill\n");
  return root;
}

test("the dry run lists the changes and writes nothing", () => {
  const root = oldBrain();
  const before = read(root, ".schema/types.yaml");
  const r = migrateMindset(root);
  assert.equal(r.wrote, false);
  assert.deepEqual(r.changes.map((c) => c.path), [".schema/types.yaml", ".claude/rules/lenses.md", ".claude/skills/intake/stages.md"]);
  assert.equal(read(root, ".schema/types.yaml"), before);
});

test("--write adds mindset and keeps the owner's own lines", () => {
  const root = oldBrain();
  const r = migrateMindset(root, { write: true });
  assert.equal(r.wrote, true);
  const types = read(root, ".schema/types.yaml");
  assert.match(types, /^# my own line$/m);
  assert.match(types, /^lenses: \[now, day, people, values, wellbeing, story, identity, mindset, future, profile, dreams\]$/m);
  assert.equal(read(root, ".claude/rules/lenses.md"), read(STARTER, ".claude/rules/lenses.md"));
  assert.equal(read(root, ".claude/skills/intake/stages.md"), read(STARTER, ".claude/skills/intake/stages.md"));
  assert.equal(read(root, ".claude/skills/intake/SKILL.md"), "my own intake skill\n");
  assert.deepEqual(r.byHand.map((c) => c.path), [".claude/skills/intake/SKILL.md"]);
});

test("a second run changes nothing", () => {
  const root = oldBrain();
  migrateMindset(root, { write: true });
  const again = migrateMindset(root);
  assert.deepEqual(again.changes, []);
});

test("a brain from today's starter needs no change", () => {
  const root = makeBrain();
  assert.deepEqual(migrateMindset(root).changes, []);
});
