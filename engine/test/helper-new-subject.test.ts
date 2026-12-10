import { test } from "node:test";
import assert from "node:assert/strict";
import { good } from "./helper-fake.ts";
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

test("the helper may propose a new subject, and the item keeps it with no path", async (t) => {
  const { group } = await readySummary(t, [NEW_TODO]);
  assert.deepEqual(
    group.items.map((i) => [i.into, i.new]),
    [[undefined, { type: "Thing", name: "Cedar boards" }]],
  );
});

test("a kept item with a proposed new subject makes that subject and files there", async (t) => {
  const { api, group } = await readySummary(t, [NEW_TODO]);
  const kept = await api.call("POST", "/api/groups/keep", {
    id: group.id,
    keep: [group.items[0].id],
  });
  const made = readNote(api.root, BOARDS);
  assert.deepEqual([kept.status, made.meta.type, made.meta.title, !!lineWith(api.root, BOARDS, "Buy cedar boards")], [200, "Thing", "Cedar boards", true]);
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

test("a done group that is not kept yet can be read again", async (t) => {
  const { api, group } = await readySummary(t, [NEW_TODO]);
  const again = await api.call("POST", "/api/jobs/retry", { id: group.id });
  assert.deepEqual([again.status, again.data.job.state, findJob(api.root, group.id)?.items], [200, "waiting", undefined]);
});

test("a kept group is not read again", async (t) => {
  const { api, group } = await readySummary(t, [NEW_TODO]);
  await api.call("POST", "/api/groups/keep", { id: group.id, keep: [] });
  const again = await api.call("POST", "/api/jobs/retry", { id: group.id });
  assert.equal(again.data.job.state, "done");
});
