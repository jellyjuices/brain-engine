import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bodyWithoutTag, bodyWithTag, lineWithoutTag, lineWithTag, noteTags, tagsInBody, tagsInLine } from "../shared/tags/index.ts";
import { apiBrain, startApi } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";

const reads: [string, string, string[]][] = [
  ["keeps the typed word and lower-cases the slug", "Pay the dentist #Health #money", ["health:Health", "money:money"]],
  ["counts a repeat once", "#health walk, then stretch #HEALTH", ["health:health"]],
  ["skips code, links, wikilinks and URLs", "see `#no` [a #no](https://x.ca/#no) [[shed#no]] https://site.ca/page#no #yes", ["yes:yes"]],
  ["skips a heading", "# Garden shed #no", []],
  ["skips a number and a mid-word hash", "issue #42 and C#sharp", []],
  ["skips a hex colour with a digit", "paint it #a1b2c3 or #0f0 or #12ab", []],
  ["keeps a letters-only hex word", "#fade #cafe #fff", ["fade:fade", "cafe:cafe", "fff:fff"]],
];

for (const [name, line, want] of reads) {
  test(`tagsInLine ${name}`, () => {
    assert.deepEqual(tagsInLine(line).map((t) => `${t.slug}:${t.word}`), want);
  });
}

test("tagsInBody skips a fenced code block", () => {
  assert.deepEqual(tagsInBody("```\n#inside\n```\nGood soil #garden").map((t) => t.slug), ["garden"]);
});

test("noteTags reads frontmatter tags and the note's own lines, not its list items", () => {
  assert.deepEqual(noteTags("Plans #home\n- [ ] Buy cedar #money", ["Garden"]).map((t) => t.slug), ["garden", "home"]);
});

test("lineWithTag puts the tag before the fields and adds a repeat once", () => {
  const once = lineWithTag("- [ ] Buy cedar boards · due 2026-12-01", "Money");
  assert.deepEqual([once, lineWithTag(once, "money")], ["- [ ] Buy cedar boards #Money · due 2026-12-01", "- [ ] Buy cedar boards #Money · due 2026-12-01"]);
});

test("lineWithTag refuses a tag with no letter", () => {
  assert.throws(() => lineWithTag("- [ ] Buy cedar", "42"), /not a tag/);
});

test("lineWithoutTag strips every spelling of the tag", () => {
  assert.equal(lineWithoutTag("- [ ] #Money Buy cedar #money · due 2026-12-01", "money"), "- [ ] Buy cedar · due 2026-12-01");
});

test("bodyWithTag adds a tag line, then joins it, and bodyWithoutTag drops the empty line", () => {
  const tagged = bodyWithTag(bodyWithTag("Good soil.\n", "garden"), "home");
  assert.deepEqual([tagged, bodyWithoutTag(bodyWithoutTag(tagged, "garden"), "home")], ["Good soil.\n\n#garden #home\n", "Good soil.\n"]);
});

test("bodyWithTag keeps a blank line between the last section and the tag line", () => {
  assert.equal(bodyWithTag("# To-dos\n\n- [ ] Buy cedar\n\n# Notes\n\n- 2026-11-05 · Door sticks\n", "garden"), "# To-dos\n\n- [ ] Buy cedar\n\n# Notes\n\n- 2026-11-05 · Door sticks\n\n#garden\n");
});

async function shedApi(t: { after: (fn: () => unknown) => void }) {
  const root = apiBrain();
  const api = await startApi({}, root);
  t.after(() => api.close());
  await api.call("POST", "/api/add", { client_id: "t1-a", text: "The shed door sticks", into: SHED, kind: "fact" });
  const line = readFileSync(join(root, SHED), "utf8").split("\n").find((l) => l.includes("door sticks"))!;
  return { root, api, line };
}

test("POST /api/tags tags a line in place, and undo takes it back", async (t) => {
  const { root, api, line } = await shedApi(t);
  const res = await api.call("POST", "/api/tags", { path: SHED, line, add: ["Home", "money"] });
  const after = readFileSync(join(root, SHED), "utf8");
  await api.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.deepEqual([res.status, res.data.line, after.includes(`${line} #Home #money`), readFileSync(join(root, SHED), "utf8").includes(line)], [200, `${line} #Home #money`, true, true]);
});

test("POST /api/tags removes a tag from a note and its frontmatter", async (t) => {
  const { api } = await shedApi(t);
  await api.call("POST", "/api/tags", { path: SHED, add: ["garden"] });
  const res = await api.call("POST", "/api/tags", { path: SHED, remove: ["garden"] });
  assert.deepEqual(res.data.tags.map((x: { slug: string }) => x.slug).includes("garden"), false);
});

test("POST /api/tags answers 400 for a missing line or note", async (t) => {
  const { api } = await shedApi(t);
  const missingLine = await api.call("POST", "/api/tags", { path: SHED, line: "- not in the note", add: ["home"] });
  const missingNote = await api.call("POST", "/api/tags", { path: "projects/no-such-shed.md", add: ["home"] });
  assert.deepEqual([missingLine.status, missingNote.status], [400, 400]);
});

test("GET /api/tags counts each thing that names a tag", async (t) => {
  const { api, line } = await shedApi(t);
  await api.call("POST", "/api/tags", { path: SHED, line, add: ["woodwork"] });
  await api.call("POST", "/api/tags", { path: SHED, add: ["Woodwork"] });
  const res = await api.call("GET", "/api/tags");
  assert.deepEqual(res.data.tags.find((x: { slug: string }) => x.slug === "woodwork")?.count, 2);
});

test("POST /api/tags answers 400 for a line that shows twice", async (t) => {
  const { root, api } = await shedApi(t);
  writeFileSync(join(root, SHED), `${readFileSync(join(root, SHED), "utf8")}\n- Same line twice\n- Same line twice\n`);
  const res = await api.call("POST", "/api/tags", { path: SHED, line: "- Same line twice", add: ["home"] });
  assert.deepEqual([res.status, res.data.error], [400, "This line shows more than once; edit it on its page."]);
});

test("POST /api/tags answers 400 for a line inside a code block", async (t) => {
  const { root, api } = await shedApi(t);
  writeFileSync(join(root, SHED), `${readFileSync(join(root, SHED), "utf8")}\n\`\`\`\n- Shed code line\n\`\`\`\n`);
  const res = await api.call("POST", "/api/tags", { path: SHED, line: "- Shed code line", add: ["home"] });
  assert.equal(res.status, 400);
});

test("POST /api/tags writes no #word on a note that has the tag already", async (t) => {
  const { root, api } = await shedApi(t);
  const before = readFileSync(join(root, "areas/home.md"), "utf8");
  const res = await api.call("POST", "/api/tags", { path: "areas/home.md", add: ["Home"] });
  assert.deepEqual([res.status, readFileSync(join(root, "areas/home.md"), "utf8")], [200, before]);
});

test("a frontmatter tag is not read as a tag, and reference still is", async (t) => {
  const { root, api } = await shedApi(t);
  writeFileSync(join(root, "resources/list.md"), "---\ntype: Note\ntitle: List\ndescription: A list.\ntags: [foo, reference]\n---\n\nA list\n");
  const note = await api.call("GET", "/api/notes/resources/list.md");
  const tags = await api.call("GET", "/api/tags");
  assert.deepEqual([note.data.tags, tags.data.tags.filter((x: { slug: string }) => ["foo", "reference"].includes(x.slug)).map((x: { slug: string }) => x.slug)], [["reference"], ["reference"]]);
});

test("add answers 400 for a tag with no letter, and writes nothing", async (t) => {
  const { root, api } = await shedApi(t);
  const before = readFileSync(join(root, SHED), "utf8");
  const res = await api.call("POST", "/api/add", { client_id: "t1-bad", text: "today: sand the door", tags: ["42"], about: [SHED] });
  assert.deepEqual([res.status, readFileSync(join(root, SHED), "utf8")], [400, before]);
});
