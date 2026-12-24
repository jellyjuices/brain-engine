import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { embedPending } from "../src/core/embed.ts";
import { find, findEntries, updateIndex, type FindResult } from "../src/core/search.ts";
import { NO_NAME } from "../shared/search/index.ts";
import { fakeEmbedder, questions, t9Brain, type Question } from "./t9-brain.ts";

const TOP = 5;

let built: Promise<string> | undefined;

function setup() {
  built ??= (async () => {
    const root = t9Brain();
    updateIndex(root);
    await embedPending(root, fakeEmbedder);
    return root;
  })();
  return built;
}

const found = (result: FindResult, q: Question) => {
  const top = result.notes.slice(0, TOP).map((hit) => hit.path);
  return q.want.every((path) => top.includes(path));
};

async function run(root: string, fused: boolean): Promise<Map<Question, boolean>> {
  const out = new Map<Question, boolean>();
  for (const q of questions()) {
    const result = fused ? await find(root, q.q, {}, fakeEmbedder) : findEntries(root, q.q, {}, { model: "none" });
    out.set(q, found(result, q));
  }
  return out;
}

function recall(results: Map<Question, boolean>, group?: Question["group"]): string {
  const picked = [...results].filter(([q]) => !group || q.group === group);
  return `${picked.filter(([, ok]) => ok).length}/${picked.length}`;
}

const missed = (results: Map<Question, boolean>, groups: Question["group"][]) =>
  [...results].filter(([q, ok]) => groups.includes(q.group) && !ok).map(([q]) => q.q);

const GROUPS = ["words", "typo", "part", "spanish", "japanese", "meaning"] as const;

const score = (results: Map<Question, boolean>) => [...results.values()].filter(Boolean).length;

function diagnose(t: TestContext, words: Map<Question, boolean>, fused: Map<Question, boolean>) {
  for (const group of GROUPS) t.diagnostic(`${group}: words ${recall(words, group)}, fused ${recall(fused, group)}`);
  t.diagnostic(`all: words ${recall(words)}, fused ${recall(fused)}`);
}

test("T9: the question set has 30 questions in every group", () => {
  const all = questions();
  assert.equal(all.length, 30);
  assert.deepEqual(GROUPS.filter((g) => !all.map((q) => q.group).includes(g)), []);
  assert.notEqual(all.find((q) => q.group === "japanese" && [...q.q].length === 2), undefined);
});

test("T9: fused recall at 5 beats words only; every typo, Spanish and Japanese question is found", async (t) => {
  const root = await setup();
  const words = await run(root, false);
  const fused = await run(root, true);
  diagnose(t, words, fused);
  assert.deepEqual(missed(fused, ["typo", "spanish", "japanese"]), []);
  assert.deepEqual(missed(words, ["spanish", "japanese"]), []);
  assert.ok(score(fused) > score(words), `fused ${recall(fused)} should beat words ${recall(words)}`);
});

test("T9: a typo ranks the close word above a word that only shares trigrams", async () => {
  const root = await setup();
  const result = await find(root, "dentst", {}, null);
  assert.equal(result.notes[0]?.path, "topics/health-log.md");
  const strings = findEntries(root, "dentst", {}, { model: "none" }).hits.map((hit) => hit.entry.subject);
  const at = (path: string) => (strings.includes(path) ? strings.indexOf(path) : Infinity);
  assert.ok(at("topics/health-log.md") < at("topics/identity.md"), `health-log at ${at("topics/health-log.md")}, identity at ${at("topics/identity.md")}`);
});

const NAMES: [string, string][] = [["Mira", "people/mira-okafor.md"], ["Mira Okafor", "people/mira-okafor.md"], ["Tomas", "people/tomas-reyes.md"], ["Tomás Reyes", "people/tomas-reyes.md"], ["Ana", "people/ana-vidal.md"]];

test("T9: the name tier stays on top with meaning in play", async () => {
  const root = await setup();
  const firsts = await Promise.all(NAMES.map(async ([q]) => {
    const result = await find(root, q, {}, fakeEmbedder);
    return [q, result.notes[0]?.path, (result.hits[0]?.tier ?? NO_NAME) < NO_NAME];
  }));
  assert.deepEqual(firsts, NAMES.map(([q, path]) => [q, path, true]));
});
