import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lockCheck } from "../shared/locked/index.ts";
import { apiBrain, apiFor } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";

const NOTE = {
  title: "Blue door",
  body: "Paint it in May.\nAsk the café about MAPLE syrup, and mum’s bowl. #red-shed",
  meta: { description: "Work on the porch.", tags: ["green-gate", "hinge"], aliases: ["Front entry", "Portal"], status: "stable" },
};

const CASES: [string, string[], boolean][] = [
  ["a word in the title", ["door"], true],
  ["a word in the text", ["syrup"], true],
  ["a word in the description", ["porch"], true],
  ["a word in a tag", ["hinge"], true],
  ["a phrase in a tag with a dash", ["green gate"], true],
  ["a phrase in a tag in the text", ["red shed"], true],
  ["a word in an alias", ["portal"], true],
  ["a word in another field", ["stable"], false],
  ["a phrase that starts in the title and ends in the text", ["door paint"], false],
  ["part of a longer word", ["map"], false],
  ["the end of a longer word", ["yrup"], false],
  ["capitals", ["maple"], true],
  ["an accent in the note only", ["cafe"], true],
  ["an accent in the list only", ["Máy"], true],
  ["two words, the second one in the note", ["willow", "paint"], true],
  ["a phrase", ["blue door"], true],
  ["a phrase over two lines", ["may. ask"], true],
  ["the words of a phrase apart", ["blue syrup"], false],
  ["a straight quote for a curly one", ["mum's"], true],
  ["a letter apostrophe for a curly one", ["mumʼs"], true],
  ["an empty list", [], false],
  ["a blank word", [" "], false],
];

for (const [name, words, want] of CASES) {
  test(`${name} ${want ? "locks" : "does not lock"} a note`, () => assert.equal(lockCheck(words)(NOTE), want));
}

const ALPHABETS: [string, string, string, boolean][] = [
  ["Japanese, with no spaces", "病気", "母の病気について", true],
  ["Greek capitals", "ΟΔΟΣ", "Η οδος μου", true],
  ["part of a Hindi word", "काम", "यह कामना है", false],
];

for (const [name, word, body, want] of ALPHABETS) {
  test(`${name} ${want ? "locks" : "does not lock"} a note`, () => assert.equal(lockCheck([word])({ title: "Note", body, meta: {} }), want));
}

test("the notes feed marks a locked note, and it opens when its word goes", async (t) => {
  t.after(() => rmSync(join(TEST_CONFIG, "privacy.json"), { force: true }));
  const root = apiBrain();
  writeFileSync(join(root, "resources/syrup.md"), "---\ntype: Note\ntitle: Syrup\ndescription: A file.\n---\n\nTap the maple in March.\n");
  const api = await apiFor(t, root);
  const locked = async () => (await api.call("GET", "/api/notes")).data.notes.filter((n: { locked?: true }) => n.locked).map((n: { path: string }) => n.path);
  const saved = await api.call("PUT", "/api/privacy", { words: [" maple ", "Maple", "blue  door"] });
  assert.deepEqual([saved.data.words, await locked()], [["maple", "blue door"], ["resources/syrup.md"]]);
  await api.call("PUT", "/api/privacy", { words: ["blue door"] });
  assert.deepEqual(await locked(), []);
});

for (const [name, word] of [["1 letter", "a"], ["61 letters", "a".repeat(61)], ["no letter", "--"]]) {
  test(`a word with ${name} is 400 and names no word`, async (t) => {
    const put = await (await apiFor(t)).call("PUT", "/api/privacy", { words: ["maple", word] });
    assert.deepEqual([put.status, put.data], [400, { error: "A word has 2 to 60 letters." }]);
  });
}
