import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor } from "./api-helpers.ts";

const JOURNAL = "journal/2026-11-04-0930-roof-day.md";
const BARE = "journal/2026-11-03-0800-bare.md";
const RUN = "goals/run-far.md";
const ALEX = "people/alex-sample.md";
const SHED = "projects/garden-shed.md";
const TO_ALEX = "- [Alex Sample](../people/alex-sample.md)";
const TO_RUN = "- [Run far](../goals/run-far.md) · blocked by";
const HEAD = "---\ntype: Journal\ntitle: Roof day\ndescription: Journal for 2026-11-04 09:30.\ndate: 2026-11-04T09:30\n---\n\n";
const MOVED_HEAD = "---\ntype: Journal\ntitle: Roof day\ndescription: Journal for 2026-11-02 09:30.\ndate: 2026-11-02T09:30\n---\n\n";
const TEXT = "We fixed the roof.\n";
const RELATED = `\n# Related\n\n- [Garden shed](../projects/garden-shed.md) · about\n${TO_RUN}\n`;

async function api(t: TestContext) {
  const root = apiBrain();
  writeFileSync(join(root, JOURNAL), `${HEAD}${TEXT}${RELATED}`);
  writeFileSync(join(root, BARE), "---\ntype: Journal\ntitle: Bare\n---\n\nNo date here.\n");
  writeFileSync(join(root, RUN), "---\ntype: Goal\ntitle: Run far\ndescription: Run.\nstatus: active\n---\n\n# Notes\n");
  const a = await apiFor(t, root);
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  const save = async (path: string, body: object) => a.call("PUT", `/api/notes/${path}`, { base: (await a.call("GET", `/api/notes/${path}`)).data.hash, ...body });
  return { a, read, save };
}

const saves = [
  { name: "a date alone keeps the time", path: JOURNAL, body: { date: "2026-11-02" }, want: `${MOVED_HEAD}${TEXT}${RELATED}` },
  { name: "a link alone replaces the first line and keeps the other", path: JOURNAL, body: { related: ALEX }, want: `${HEAD}${TEXT}\n# Related\n\n${TO_ALEX}\n${TO_RUN}\n` },
  { name: "an empty link takes only the first line away", path: JOURNAL, body: { related: "" }, want: `${HEAD}${TEXT}\n# Related\n\n${TO_RUN}\n` },
  { name: "text, title, date and link go in together", path: JOURNAL, body: { title: "Wet day", body: `It rained.\n${RELATED}`, date: "2026-11-02", related: ALEX }, want: `${MOVED_HEAD.replace("title: Roof day", "title: Wet day")}It rained.\n\n# Related\n\n${TO_ALEX}\n${TO_RUN}\n` },
  { name: "a note with no date and no # Related gets both", path: BARE, body: { date: "2026-11-02", related: ALEX }, want: `---\ntype: Journal\ntitle: Bare\ndate: 2026-11-02\n---\n\nNo date here.\n\n# Related\n\n${TO_ALEX}\n` },
];

for (const { name, path, body, want } of saves) {
  test(`PUT /api/notes: ${name}, and one Undo puts it all back`, async (t) => {
    const { a, read, save } = await api(t);
    const before = read(path);
    const res = await save(path, body);
    assert.deepEqual([res.status, res.data.path, read(path)], [200, path, want]);
    await a.call("POST", "/api/undo", { id: res.data.undo_id });
    assert.equal(read(path), before);
  });
}

const refused = [
  { path: JOURNAL, body: { date: "2026-11-06" }, error: /today or earlier/ },
  { path: JOURNAL, body: { date: "2026-02-30" }, error: /must look like/ },
  { path: SHED, body: { date: "2026-11-02" }, error: /Only a journal/ },
  { path: JOURNAL, body: { title: "Lost", related: "people/nobody.md" }, error: /No note at people\/nobody\.md/ },
  { path: JOURNAL, body: { related: JOURNAL }, error: /cannot link to itself/ },
  { path: JOURNAL, body: { related: 5 }, error: /"related" must be/ },
];

test("PUT /api/notes with a bad date or link is 400, a stale base is 409, and nothing changes", async (t) => {
  const { a, read, save } = await api(t);
  const before = [read(JOURNAL), read(SHED)];
  const replies = await Promise.all(refused.map((c) => save(c.path, c.body)));
  assert.deepEqual(replies.map((r, i) => [r.status, refused[i].error.test(r.data.error)]), refused.map(() => [400, true]));
  const stale = await a.call("PUT", `/api/notes/${JOURNAL}`, { base: "old", date: "2026-11-02", related: ALEX });
  assert.deepEqual([stale.status, stale.data.current.path], [409, JOURNAL]);
  assert.deepEqual([read(JOURNAL), read(SHED)], before);
});

test("a second send writes nothing, and so does a save with no change", async (t) => {
  const { a, read, save } = await api(t);
  const same = await save(JOURNAL, { date: "2026-11-04", related: SHED });
  assert.deepEqual([same.status, same.data.undo_id, read(JOURNAL)], [200, undefined, `${HEAD}${TEXT}${RELATED}`]);
  const body = { base: same.data.hash, date: "2026-11-02", related: "", client_id: "note-save-1" };
  const first = await a.call("PUT", `/api/notes/${JOURNAL}`, body);
  const log = read(".log.jsonl");
  const second = await a.call("PUT", `/api/notes/${JOURNAL}`, body);
  assert.deepEqual([second.status, second.data.hash, read(".log.jsonl")], [200, first.data.hash, log]);
});

test("POST /api/goal-fields gives the new hash, so a second save needs no read", async (t) => {
  const { a, read } = await api(t);
  const { hash } = (await a.call("GET", `/api/goals/${RUN}`)).data;
  const first = await a.call("POST", "/api/goal-fields", { path: RUN, base: hash, title: "Run further" });
  const second = await a.call("POST", "/api/goal-fields", { path: RUN, base: first.data.hash, when: "next year" });
  assert.equal(second.status, 200);
  assert.match(read(RUN), /title: Run further\n[^]*when: next year\n/);
});
