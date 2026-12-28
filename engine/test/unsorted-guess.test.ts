import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startApi, type Api } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";
import { fakeEmbedder } from "./t9-brain.ts";
import { moveLine } from "../src/capture/sorted.ts";
import { useEmbedder } from "../src/core/search.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import type { Embedder } from "../src/core/embed.ts";

const topic = (title: string, body: string) => `---\ntype: Topic\ntitle: ${title}\ndescription: ${title}.\n---\n\n# To-dos\n\n# Notes\n\n${body}`;
const LINE = "- 2026-10-02 · Wax the old frame";
const WORDS = "wax the old frame";

interface Row {
  kind: string;
  path: string;
  text: string;
  guess?: { into: string; how: string; sure: boolean };
}

function brain(): string {
  const root = makeBrain();
  writeFileSync(join(root, "topics/cycling.md"), topic("Cycling", `${LINE}\n`));
  writeFileSync(join(root, "topics/garage.md"), topic("Garage", ""));
  return root;
}

async function withBrain(t: { after: (fn: () => void) => void }, root: string): Promise<Api> {
  const api = await startApi({}, root);
  t.after(() => {
    api.close();
    useEmbedder(undefined);
  });
  return api;
}

const addCapture = (api: Api, id: string, text: string) =>
  api.call("POST", "/api/inbox", { client_id: id, text, created_at: "2026-11-05T09:00:00" });

async function captureRows(api: Api, auth?: string): Promise<Row[]> {
  const list = (await api.call("GET", "/api/unsorted", undefined, auth)).data;
  return list.items.filter((i: Row) => i.kind === "capture");
}

test("S4: Unsorted gives a capture the subject the owner taught with a move", async (t) => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const api = await withBrain(t, root);
  await addCapture(api, "g1", WORDS);
  assert.deepEqual((await captureRows(api))[0]?.guess, { into: "topics/garage.md", how: "learned", sure: true });
});

const REFERENCES = [
  { by: "a link", text: `${WORDS} with [Cycling](../topics/cycling.md)`, into: "topics/cycling.md" },
  { by: "an @name", text: `${WORDS} with @Cycling`, into: "topics/cycling.md" },
  { by: "past a link to a note that is not there,", text: `[Gone](../topics/gone.md) and @Cycling`, into: "topics/cycling.md" },
];

for (const c of REFERENCES) {
  test(`S7: Unsorted reads ${c.by} before it guesses`, async (t) => {
    const root = brain();
    moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
    const api = await withBrain(t, root);
    await addCapture(api, "g1", c.text);
    assert.equal((await captureRows(api))[0]?.guess?.into, c.into);
  });
}

test("S7: the Sort run files a row on its own date with no When picked", async (t) => {
  const root = brain();
  const api = await withBrain(t, root);
  const held = await addCapture(api, "g1", "2026-12-20 Wax the old frame");
  await api.call("POST", "/api/sort", { path: held.data.path, into: "topics/garage.md", when: "2026-12-20" });
  assert.match(readFileSync(join(root, "topics/garage.md"), "utf8"), /^- \[ \] .*Wax the old frame · due 2026-12-20$/m);
});

test("S4: Unsorted gives a capture no guess when no move taught it and no subject fits", async (t) => {
  const api = await withBrain(t, brain());
  await addCapture(api, "g1", WORDS);
  assert.equal((await captureRows(api))[0]?.guess, undefined);
});

test("S4: a capture never gets a guess that points into the inbox, even when its words match its own title", async (t) => {
  const api = await withBrain(t, makeBrain());
  await addCapture(api, "g1", WORDS);
  const into = (await captureRows(api))[0]?.guess?.into ?? "";
  assert.equal(into.startsWith("inbox/"), false);
});

test("S4: an add after a move stays in the inbox and its guess is the new subject", async (t) => {
  const root = brain();
  const api = await withBrain(t, root);
  const first = await addCapture(api, "g1", WORDS);
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const second = await addCapture(api, "g2", `${WORDS} again`);
  const rows = await captureRows(api);
  assert.deepEqual(
    [first.data.saved, second.data.saved, rows.map((r) => r.guess?.into), rows.map((r) => r.guess?.how)],
    ["inbox", "inbox", ["topics/garage.md", "topics/garage.md"], ["learned", "learned"]],
  );
});

test("S4: an agent gets the Unsorted rows with no guess", async (t) => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const api = await withBrain(t, root);
  await addCapture(api, "g1", WORDS);
  const rows = await captureRows(api, issueAgentToken(api.agentFile));
  assert.deepEqual(rows.map((r) => [r.text, r.guess]), [[WORDS, undefined]]);
});

test("S4: a guess that throws still returns the row, with no guess", async (t) => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const api = await withBrain(t, root);
  await addCapture(api, "g1", WORDS);
  const broken: Embedder = {
    embed: fakeEmbedder.embed,
    get model(): string {
      throw new Error("model gone");
    },
  };
  useEmbedder(broken);
  const rows = await captureRows(api);
  assert.deepEqual(rows.map((r) => [r.text, r.guess]), [[WORDS, undefined]]);
});

test("S4: a second call with nothing changed asks the embedder nothing", async (t) => {
  const api = await withBrain(t, brain());
  await addCapture(api, "g1", WORDS);
  const embedder = countingEmbedder();
  await captureRows(api);
  const afterFirst = embedder.count();
  await captureRows(api);
  assert.deepEqual([afterFirst, embedder.count()], [1, 1]);
});

function countingEmbedder(): { count: () => number } {
  let asked = 0;
  useEmbedder({
    model: fakeEmbedder.model,
    embed: (texts, kind) => {
      asked += 1;
      return fakeEmbedder.embed(texts, kind);
    },
  });
  return { count: () => asked };
}

test("S4: an edited subject makes the next call ask the embedder again", async (t) => {
  const root = brain();
  const api = await withBrain(t, root);
  await addCapture(api, "g1", WORDS);
  const embedder = countingEmbedder();
  await captureRows(api);
  const garage = join(root, "topics/garage.md");
  writeFileSync(garage, topic("Garage", "- 2026-11-01 · Old frames hang on the back wall\n"));
  utimesSync(garage, new Date("2030-01-01T00:00:00Z"), new Date("2030-01-01T00:00:00Z"));
  await captureRows(api);
  assert.equal(embedder.count(), 2);
});

test("S4: a guess made with no embedder is not kept, so the next call with one asks it", async (t) => {
  const api = await withBrain(t, brain());
  await addCapture(api, "g1", WORDS);
  useEmbedder(null);
  await captureRows(api);
  const embedder = countingEmbedder();
  await captureRows(api);
  assert.equal(embedder.count(), 1);
});

test("S4: a new lesson makes the next call guess again", async (t) => {
  const root = brain();
  const api = await withBrain(t, root);
  await addCapture(api, "g1", WORDS);
  const before = (await captureRows(api))[0]?.guess;
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const after = (await captureRows(api))[0]?.guess;
  assert.deepEqual([before, after?.into], [undefined, "topics/garage.md"]);
});
