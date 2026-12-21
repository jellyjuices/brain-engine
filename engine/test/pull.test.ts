import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";
import { addDays, today } from "../src/core/notes.ts";
import { loadAll } from "../src/core/files.ts";
import { pull, readRelayConfig, saveItem } from "../src/capture/pull.ts";
import { makeBrain } from "./fixture.ts";

interface Fake { server: Server; url: string; acks: string[][]; tokens: string[] }

const TOKEN = "relay-4f9c2a7e1b";

async function fakeRelay(t: TestContext, items: unknown[]): Promise<Fake> {
  const fake = { acks: [] as string[][], tokens: [] as string[] } as Fake;
  fake.server = createServer((req, res) => {
    fake.tokens.push(String(req.headers["x-relay-token"]));
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/relay/pending") return void res.end(JSON.stringify({ items }));
      if (req.url === "/relay/ack") fake.acks.push(JSON.parse(body).client_ids);
      res.end("{}");
    });
  });
  fake.server.listen(0, "127.0.0.1");
  await once(fake.server, "listening");
  t.after(() => fake.server.close());
  fake.url = `http://127.0.0.1:${(fake.server.address() as AddressInfo).port}`;
  return fake;
}

const item = (id: string, text: string) => ({ client_id: id, created_at: "2026-11-05T09:00:00", text, tags: [] });

test("pull lands each capture once and acks it", async (t) => {
  const root = makeBrain();
  const fake = await fakeRelay(t, [item("a1", "Buy milk"), item("a2", "Call Mom")]);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.equal(r.pulled, 2);
  assert.equal(readdirSync(join(root, "inbox")).length, 2);
  assert.deepEqual(fake.acks, [["a1", "a2"]]);
  assert.deepEqual(fake.tokens.filter((sent) => sent !== TOKEN), []);
  assert.deepEqual(loadAll(root).filter((n) => n.meta.client_id).map((n) => n.meta.client_id).sort(), ["a1", "a2"]);
});

test("pull skips a client_id already in the inbox and does not write it twice", async (t) => {
  const root = makeBrain();
  const fake = await fakeRelay(t, [item("a1", "Buy milk")]);
  await pull(root, { url: fake.url, token: TOKEN });
  const again = await pull(root, { url: fake.url, token: TOKEN });
  assert.equal(again.pulled, 0);
  assert.equal(again.skipped, 1);
  assert.equal(readdirSync(join(root, "inbox")).length, 1);
});

test("pull acks only what it wrote or already has, and ignores bad rows", async (t) => {
  const root = makeBrain();
  const fake = await fakeRelay(t, [item("a1", "Buy milk"), { client_id: "bad" }, { text: "no id" }]);
  await pull(root, { url: fake.url, token: TOKEN });
  assert.deepEqual(fake.acks, [["a1"]]);
});

test("pull sends no ack when nothing is pending", async (t) => {
  const root = makeBrain();
  const fake = await fakeRelay(t, []);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.equal(r.pulled, 0);
  assert.deepEqual(fake.acks, []);
});

test("readRelayConfig returns null when relay.env is missing", () => {
  const dir = mkdtempSync(join(tmpdir(), "relay-"));
  assert.equal(readRelayConfig(join(dir, "none.env")), null);
});

test("readRelayConfig reads relay.env and trims the trailing slash", () => {
  const path = join(mkdtempSync(join(tmpdir(), "relay-")), "relay.env");
  writeFileSync(path, `RELAY_URL="https://brain.example.com/"\nRELAY_TOKEN=${TOKEN}\n`);
  assert.deepEqual(readRelayConfig(path), { url: "https://brain.example.com", token: TOKEN });
});

function brainWithOmar(): string {
  const root = makeBrain();
  writeFileSync(join(root, "people/omar.md"), "---\ntype: Person\ntitle: Omar\ndescription: A friend.\n---\n\n# To-dos\n\n# Notes\n");
  return root;
}
const read = (root: string, rel: string) => readFileSync(join(root, rel), "utf8");
const into = (id: string, text: string, path: string) => ({ ...item(id, text), into: path });

test("pull holds an item that names a note in Unsorted and leaves the note alone", async (t) => {
  const root = brainWithOmar();
  const before = read(root, "people/omar.md");
  const fake = await fakeRelay(t, [into("n1", "tomorrow: call him back", "people/omar.md")]);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.deepEqual({ pulled: r.pulled, filed: r.filed, inbox: readdirSync(join(root, "inbox")).length }, { pulled: 1, filed: 0, inbox: 1 });
  assert.equal(read(root, "people/omar.md"), before);
  assert.deepEqual(fake.acks, [["n1"]]);
});

test("pull holds an item that names a bad note, an inbox note or one outside the folder", async (t) => {
  const root = brainWithOmar();
  const fake = await fakeRelay(t, [into("m1", "today: gone", "people/nobody.md"), into("m2", "to inbox", "../outside.md"), into("m3", "not filed", "inbox/x.md")]);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.equal(r.filed, 0);
  assert.equal(readdirSync(join(root, "inbox")).length, 3);
  assert.deepEqual(fake.acks, [["m1", "m2", "m3"]]);
});

test("pull files an item with a tag and a date, skipping the inbox", async (t) => {
  const root = brainWithOmar();
  const fake = await fakeRelay(t, [{ ...item("t1", "tomorrow: renew the passport"), tags: ["general"] }]);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.deepEqual({ filed: r.filed, inbox: readdirSync(join(root, "inbox")).length }, { filed: 1, inbox: 0 });
});

test("pull holds an item with a tag and no date in Unsorted", async (t) => {
  const root = brainWithOmar();
  const fake = await fakeRelay(t, [{ ...item("t2", "renew the passport"), tags: ["general"] }]);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.deepEqual({ filed: r.filed, inbox: readdirSync(join(root, "inbox")).length }, { filed: 0, inbox: 1 });
});

const routed: [string, string, string][] = [
  ["a note: fact about a person is filed on them", "note: Omar moved to Vancouver", "filed"],
  ["a to-do that mentions only a person is filed on them", "tomorrow: call Omar back", "filed"],
  ["plain text with no date and no subject stays in the inbox", "a loose thought", "inbox"],
];

for (const [label, text, saved] of routed) {
  test(`saveItem: ${label}`, () => {
    assert.equal(saveItem(brainWithOmar(), item("r1", text)).saved, saved);
  });
}

test("saveItem files a to-do that names only a person on them, marked check", () => {
  const root = brainWithOmar();
  saveItem(root, item("r2", "tomorrow: call Omar back"));
  assert.match(read(root, "people/omar.md"), /^- \[ \] call Omar back · due \d{4}-\d{2}-\d{2} · check$/m);
});

test("saveItem files a to-do the sorter is sure of with no check", () => {
  const root = brainWithOmar();
  const guess = { into: "people/omar.md", how: "near" as const, sure: true, people: [], re: [] };
  saveItem(root, item("r3", "tomorrow: return the ladder"), guess);
  assert.match(read(root, "people/omar.md"), /^- \[ \] return the ladder · due \d{4}-\d{2}-\d{2}$/m);
});

test("saveItem leaves a capture in the inbox when the sorter has no guess", () => {
  const root = brainWithOmar();
  const none = { into: null, how: "none" as const, sure: false, people: [], re: [] };
  assert.equal(saveItem(root, { ...item("r4", "buy oat milk"), kind: "todo" as const }, none).saved, "inbox");
});

const SURE = "tomorrow: pump the tyre on Cycling";

function brainWithCycling(): string {
  const root = makeBrain();
  writeFileSync(join(root, "topics/cycling.md"), "---\ntype: Topic\ntitle: Cycling\ndescription: Rides.\n---\n\n# To-dos\n\n# Notes\n");
  return root;
}

test("S9: pull holds an add in Unsorted even when the guess is sure, and keeps its text for the row guess", async (t) => {
  const root = brainWithCycling();
  const fake = await fakeRelay(t, [item("h1", SURE), { ...item("h2", "note: Cycling is fun"), kind: "fact" }]);
  const r = await pull(root, { url: fake.url, token: TOKEN });
  assert.equal(r.filed, 0);
  assert.equal(readdirSync(join(root, "inbox")).length, 2);
  assert.doesNotMatch(read(root, "topics/cycling.md"), /pump|fun/);
  const held = loadAll(root).find((n) => n.meta.client_id === "h1");
  assert.equal(held?.body.trim(), SURE);
  assert.deepEqual(fake.acks, [["h1", "h2"]]);
});

test("S9: a held add is not added twice on retry", async (t) => {
  const root = brainWithCycling();
  const fake = await fakeRelay(t, [item("h3", SURE)]);
  await pull(root, { url: fake.url, token: TOKEN });
  const again = await pull(root, { url: fake.url, token: TOKEN });
  assert.equal(again.pulled, 0);
  assert.equal(again.skipped, 1);
  assert.equal(readdirSync(join(root, "inbox")).length, 1);
});

function brainWithAlex(): string {
  const root = makeBrain();
  writeFileSync(join(root, "people/alex.md"), "---\ntype: Person\ntitle: Alex\ndescription: A friend.\n---\n\n# To-dos\n\n# Notes\n");
  return root;
}

test("S6b: an add with a leading date and no kind files as a dated to-do, @name kept", () => {
  const root = brainWithAlex();
  assert.equal(saveItem(root, item("d1", "2026-12-20 Call @Alex")).saved, "filed");
  const body = read(root, "people/alex.md");
  assert.match(body, /^- \[ \] .*Call @Alex.* · due 2026-12-20/m);
  assert.doesNotMatch(body, /# Notes\n[\s\S]*Call/);
});

test("S6b: a trailing date, and a past date, also file as a to-do", () => {
  const root = brainWithAlex();
  saveItem(root, item("d2", "Call @Alex 2026-12-22"));
  saveItem(root, item("d3", "2020-01-02 Pay @Alex back"));
  const body = read(root, "people/alex.md");
  assert.match(body, /^- \[ \] .*Call @Alex.* · due 2026-12-22/m);
  assert.match(body, /^- \[ \] .*Pay @Alex back.* · due 2020-01-02/m);
});

test("S6b: an explicit kind keeps its kind with a date in the text", () => {
  const root = brainWithAlex();
  saveItem(root, { ...item("d4", "2026-12-20 Alex moved"), kind: "fact" as const });
  const body = read(root, "people/alex.md");
  assert.doesNotMatch(body, /- \[ \] .*Alex moved/);
  assert.match(body, /Alex moved/);
});

test("S6b: a date in the middle of a note stays a note, and no date stays where it files today", () => {
  const root = brainWithAlex();
  saveItem(root, item("d5", "We met @Alex on 2026-12-20 and talked for hours"));
  assert.doesNotMatch(read(root, "people/alex.md"), /- \[ \]/);
  assert.equal(saveItem(root, item("d6", "a loose thought")).saved, "inbox");
});
