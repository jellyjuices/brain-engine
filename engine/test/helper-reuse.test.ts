import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { good } from "./helper-fake.ts";
import { loadAll } from "../src/core/files.ts";
import { subjectsFor } from "../src/helper/subjects.ts";
import { askAbout, EMPTY, helperApi, RAW, runJobs, saveAnswer } from "./groups-helpers.ts";

const FROM = "I feel calm when I work on the shed.";
const MOM = "people/rosa-sample.md";
const DAD = "people/joe-sample.md";
const KIKO = "people/kiko-sample.md";

interface Item {
  into?: string;
  new?: { type: string; name: string };
}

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

async function sorted(t: { after: (fn: () => void) => void }, names: string[]): Promise<Item[]> {
  const { api, fake } = await helperApi(t);
  family(api.root);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, notes: names.map(note) }));
  await runJobs(api.root);
  return (await api.call("GET", "/api/groups")).data.groups[0].items as Item[];
}

test("a new subject that names the owner's family files into the person they already have", async (t) => {
  const items = await sorted(t, ["Mother", "my Dad", "Parent"]);
  assert.deepEqual(
    items.map((i) => [i.into, i.new?.name]),
    [[MOM, undefined], [DAD, undefined], [undefined, "Parent"]],
  );
});

test("search finds a person by the name in their file name, so no new subject is made", async (t) => {
  const items = await sorted(t, ["Kiko Sample", "Cedar boards"]);
  assert.deepEqual(
    items.map((i) => [i.into, i.new?.name]),
    [[KIKO, undefined], [undefined, "Cedar boards"]],
  );
});

test("a family member listed as a relation in the owner's own notes gets the kin words", async (t) => {
  const { api } = await helperApi(t);
  family(api.root);
  writeFileSync(join(api.root, "me/family.md"), "---\ntype: Lens\ntitle: Family\n---\n\n# People\n\n- [Francisco](../people/kiko-sample.md) · brother · since 1990\n");
  const kiko = subjectsFor(loadAll(api.root), "My brother called.").find((s) => s.path === KIKO);
  assert.deepEqual(["brother", "sibling"].filter((word) => !kiko?.aliases.includes(word)), []);
});

test("the model sees the owner's family when the answer says mother or dad", async (t) => {
  const { api } = await helperApi(t);
  family(api.root);
  const paths = (text: string) => subjectsFor(loadAll(api.root), text).filter((s) => s.type === "Person").map((s) => [s.path, s.aliases]);
  assert.deepEqual(paths("I spend all day with my mother. My dad is cold."), [
    [MOM, ["mother", "mom", "parent"]],
    [DAD, ["father", "dad", "parent"]],
  ]);
  assert.deepEqual(paths(RAW).map(([p]) => p), ["people/alex-sample.md"]);
});
