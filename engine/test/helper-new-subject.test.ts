import { test } from "node:test";
import assert from "node:assert/strict";
import { good } from "./helper-fake.ts";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain } from "./api-helpers.ts";
import { loadAll } from "../src/core/files.ts";
import { subjectsFor } from "../src/helper/subjects.ts";
import { readNote } from "../src/core/files.ts";
import { keepQuoted } from "../src/helper/guard.ts";
import { findJob, listJobs } from "../src/helper/store.ts";
import { askAbout, EMPTY, helperApi, lineWith, RAW, runJobs, saveAnswer, SHED, userPrompt } from "./groups-helpers.ts";

const FROM = "I need to buy cedar boards on Friday.";
const NEW_TODO = {
  text: "Buy cedar boards",
  into: "new",
  new_name: "Cedar boards",
  new_type: "Thing",
  check: false,
  from: FROM,
};
const BOARDS = "things/cedar-boards.md";

interface Item {
  id: string;
  into?: string;
  new?: { type: string; name: string };
}

async function readySummary(t: { after: (fn: () => void) => void }, todos: unknown[]) {
  const setup = await helperApi(t);
  askAbout(setup.api.root, "now", "full");
  await saveAnswer(setup.api);
  setup.fake.replies.push(good({ ...EMPTY, todos }));
  await runJobs(setup.api.root);
  const group = (await setup.api.call("GET", "/api/groups")).data.groups[0] as {
    id: string;
    run: number;
    items: Item[];
  };
  return { ...setup, group };
}

test("a new subject the helper proposes has no path, and keeping the item makes it and files there", async (t) => {
  const { api, group } = await readySummary(t, [NEW_TODO]);
  const proposed = group.items.map((i) => [i.into, i.new]);
  const kept = await api.call("POST", "/api/groups/keep", { id: group.id, keep: [group.items[0].id] });
  const made = readNote(api.root, BOARDS);
  assert.deepEqual(
    [proposed, kept.status, made.meta.type, made.meta.title, !!lineWith(api.root, BOARDS, "Buy cedar boards")],
    [[[undefined, { type: "Thing", name: "Cedar boards" }]], 200, "Thing", "Cedar boards", true],
  );
});

test("the owner's move beats the proposed new subject", async (t) => {
  const { api, group } = await readySummary(t, [NEW_TODO]);
  const id = group.items[0].id;
  await api.call("POST", "/api/groups/keep", { id: group.id, keep: [id], into: { [id]: SHED } });
  assert.deepEqual([!!lineWith(api.root, SHED, "Buy cedar boards"), listJobs(api.root).length], [true, 1]);
  assert.throws(() => readNote(api.root, BOARDS));
});

test("a new subject with no name or an odd type is dropped", () => {
  const items = [
    { ...NEW_TODO, new_name: "" },
    { ...NEW_TODO, new_type: "Lens" },
    { ...NEW_TODO, into: "areas/nowhere.md", new_name: undefined },
  ];
  assert.deepEqual(keepQuoted(RAW, items, new Set([SHED])), { kept: [], no_quote: 0, off_list: 3 });
});

test("the model sees the areas and topics, not only the subjects the answer names", async (t) => {
  const { fake } = await readySummary(t, []);
  const prompt = userPrompt(fake);
  assert.deepEqual([prompt.includes("areas/sense-of-self.md | Area"), prompt.includes(`${SHED} |`), prompt.includes("areas/general.md")], [true, true, true]);
});

test("a done group can be read again until it is kept", async (t) => {
  const { api, fake, group } = await readySummary(t, [NEW_TODO]);
  fake.replies.push(good({ ...EMPTY, todos: [NEW_TODO] }));
  const retry = () => api.call("POST", "/api/jobs/retry", { id: group.id });
  const again = await retry();
  assert.deepEqual([again.status, again.data.job.state, findJob(api.root, group.id)?.items], [200, "waiting", undefined]);
  await runJobs(api.root);
  await api.call("POST", "/api/groups/keep", { id: group.id, keep: [] });
  assert.equal((await retry()).data.job.state, "done");
});

const MOM = "people/rosa-sample.md";
const DAD = "people/joe-sample.md";
const KIKO = "people/kiko-sample.md";

const person = (title: string, pronouns: string, description = "") =>
  `---\ntype: Person\ntitle: ${title}\npronouns: ${pronouns}\n${description && `description: "${description}"\n`}tags: []\n---\n\n# Who\n`;

function family(root: string): void {
  writeFileSync(join(root, MOM), person("Rosa Sample", "she/her", "My mother. She lives nearby."));
  writeFileSync(join(root, DAD), person("Joe Sample", "he/him"));
  writeFileSync(join(root, KIKO), person("Francisco Sample", "he/him"));
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me/family.md"), "---\ntype: Lens\ntitle: Family\n---\n\n- My [dad](../people/joe-sample.md) and I talk on Sundays.\n");
}

const note = (new_name: string) => ({ text: `About ${new_name}`, into: "new", new_name, new_type: "Person", check: false, from: FROM });

async function sortedPeople(t: { after: (fn: () => void) => void }, names: string[]): Promise<Item[]> {
  const { api, fake } = await helperApi(t);
  family(api.root);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, notes: names.map(note) }));
  await runJobs(api.root);
  return (await api.call("GET", "/api/groups")).data.groups[0].items as Item[];
}

test("a new subject for a family word or a file-name match files into the person the owner has", async (t) => {
  const items = await sortedPeople(t, ["Mother", "my Dad", "Parent", "Kiko Sample", "Cedar boards"]);
  assert.deepEqual(
    items.map((i) => [i.into, i.new?.name]),
    [[MOM, undefined], [DAD, undefined], [undefined, "Parent"], [KIKO, undefined], [undefined, "Cedar boards"]],
  );
});

test("the model sees the owner's family when the answer says mother or dad", () => {
  const root = apiBrain();
  family(root);
  const paths = (text: string) => subjectsFor(loadAll(root), text).filter((s) => s.type === "Person").map((s) => [s.path, s.aliases]);
  assert.deepEqual(paths("I spend all day with my mother. My dad is cold."), [
    [MOM, ["mother", "mom", "parent"]],
    [DAD, ["father", "dad", "parent"]],
  ]);
  assert.deepEqual(paths(RAW).map(([p]) => p), ["people/alex-sample.md"]);
});
