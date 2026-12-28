import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lensLines } from "../src/intake/lens-lines.ts";
import { addThread } from "../src/intake/threads.ts";
import { intakeCommand } from "../src/interface/cli-intake.ts";
import { type CliContext, parseCli } from "../src/interface/cli-shared.ts";
import { apiBrain, apiFor } from "./api-helpers.ts";

const NOTE = "---\ntype: Lens\ntitle: Now\ndescription: A sample lens.\nlens: now\nprivacy: full\n---\n\n# Open threads\n\n# Intake log\n\n## 2026-02-04\n\n- Work takes up everything. · by claude\n";

function lensBrain(): string {
  const root = apiBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me/now.md"), NOTE);
  return root;
}

const read = (root: string) => readFileSync(join(root, "me/now.md"), "utf8");
const firstId = (root: string) => lensLines(root, "now")[0].id;

function run(root: string, ...argv: string[]) {
  const reports: any[] = [];
  const { values, positionals } = parseCli(argv);
  const c: CliContext = { root, cmd: "intake", args: positionals, flags: values, interactive: false, json: (v) => reports.push(v), report: (data) => reports.push(data) };
  return { code: intakeCommand(c), reports };
}

test("POST /api/intake/related gives old lines and says a look back is free", async (t) => {
  const root = lensBrain();
  const api = await apiFor(t, root);
  const res = await api.call("POST", "/api/intake/related", { lens: "now", answer: "Work is calm now." });
  assert.equal(res.status, 200);
  assert.deepEqual(res.data, { lookBack: { ok: true }, lines: [{ id: firstId(root), lens: "now", date: "2026-02-04", text: "Work takes up everything." }], more: 0 });
});

test("POST /api/intake/related refuses an unknown lens and a bad limit", async (t) => {
  const api = await apiFor(t, lensBrain());
  const lens = await api.call("POST", "/api/intake/related", { lens: "nope", answer: "x" });
  const limit = await api.call("POST", "/api/intake/related", { lens: "now", answer: "x", limit: 0 });
  assert.deepEqual([lens.status, limit.status], [400, 400]);
});

test("POST /api/intake/save with revisits needs no saved question and links the line", async (t) => {
  const root = lensBrain();
  const api = await apiFor(t, root);
  const res = await api.call("POST", "/api/intake/save", { lens: "now", question: "What do you notice now?", line: "Work is calm.", revisits: firstId(root), answer: "changed" });
  assert.equal(res.status, 200);
  assert.match(read(root), / {2}- Revisits now-[0-9a-f]{8} · changed/);
});

test("POST /api/intake/skip with revisits passes on the look back", async (t) => {
  const root = lensBrain();
  const api = await apiFor(t, root);
  const res = await api.call("POST", "/api/intake/skip", { revisits: firstId(root) });
  assert.equal(res.status, 200);
  assert.match(read(root), /look_back: \{now-[0-9a-f]{8}: \{skipped: 1, looked: 2026-11-05\}\}/);
});

test("POST /api/intake/skip with revisits and hard marks the line", async (t) => {
  const root = lensBrain();
  const api = await apiFor(t, root);
  await api.call("POST", "/api/intake/skip", { revisits: firstId(root), hard: true });
  const res = await api.call("POST", "/api/intake/related", { lens: "now", answer: "Work.", asked: true });
  assert.deepEqual(res.data.lines, []);
});

test("GET /api/intake/next leaves out look-back threads and keeps the others", async (t) => {
  const root = lensBrain();
  addThread(root, { question: "Is work still everything?", lens: "now", revisits: firstId(root) });
  addThread(root, { question: "What feels calm?", lens: "now" });
  const api = await apiFor(t, root);
  const res = await api.call("GET", "/api/intake/next");
  assert.deepEqual(res.data.threads.map((x: { question: string }) => x.question), ["What feels calm?"]);
});

test("brain intake save --revisits --held saves the pair", async () => {
  const root = lensBrain();
  const { code } = run(root, "save", "now", "Still work.", "--revisits", firstId(root), "--held");
  assert.equal(await code, 0);
  assert.match(read(root), / · held/);
});

const badSaves = [
  { name: "no answer", flags: ["--revisits", "now-00000000"] },
  { name: "both answers", flags: ["--revisits", "now-00000000", "--held", "--changed"] },
  { name: "an answer with no line", flags: ["--held"] },
];

for (const row of badSaves) {
  test(`brain intake save refuses ${row.name}`, async () => {
    const root = lensBrain();
    assert.equal(await run(root, "save", "now", "Still work.", ...row.flags).code, 1);
    assert.equal(read(root), NOTE);
  });
}

test("brain intake related reports the old lines, and needs a lens", async () => {
  const root = lensBrain();
  const { code, reports } = run(root, "related", "Work is calm now.", "--lens", "now", "--json");
  assert.deepEqual([await code, reports[0].lines[0].id], [0, firstId(root)]);
  assert.equal(await run(root, "related", "Work is calm now.").code, 1);
});

test("brain intake look-back hard marks a line, and an unknown action fails", async () => {
  const root = lensBrain();
  assert.equal(await run(root, "look-back", "hard", firstId(root)).code, 0);
  assert.match(read(root), /hard: true/);
  assert.equal(await run(root, "look-back", "nope", firstId(root)).code, 1);
});
