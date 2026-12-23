import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readSettings, stagesDone } from "../src/intake/lenses.ts";
import { addThread, listThreads } from "../src/intake/threads.ts";
import { intakeCommand } from "../src/interface/cli-intake.ts";
import { type CliContext, parseCli } from "../src/interface/cli-shared.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(
    join(root, "me", "settings.yaml"),
    'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n',
  );
  return root;
}

function run(root: string, ...argv: string[]) {
  const reports: unknown[] = [];
  const { values, positionals } = parseCli(argv);
  const c: CliContext = {
    root,
    cmd: "intake",
    args: positionals,
    flags: values,
    interactive: false,
    json: (v) => reports.push(v),
    report: (data) => reports.push(data),
  };
  return { code: intakeCommand(c), reports };
}

test("intake done marks a stage and reports it", async () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const { code, reports } = run(root, "done", "day");
  assert.equal(await code, 0);
  assert.equal((reports[0] as { key: string }).key, "day");
  assert.equal(stagesDone(readSettings(root)).day, "2026-11-04");
});

test("intake done with no stage fails with exit 1", async () => {
  assert.equal(await run(fixture(), "done").code, 1);
});

test("intake done work-scoped on a fresh brain exits 1 and marks nothing", async () => {
  const root = fixture();
  assert.equal(await run(root, "done", "work-scoped").code, 1);
  assert.equal(stagesDone(readSettings(root))["work-scoped"], undefined);
});

test("intake done on an unknown stage still throws", async () => {
  await assert.rejects(async () => run(fixture(), "done", "99").code, /unknown stage/);
});

test("intake save writes the answer to the lens note", async () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const { code, reports } = run(root, "save", "day", "Sample text, then more text.");
  assert.equal(await code, 0);
  const path = (reports[0] as { path: string }).path;
  assert.ok(existsSync(join(root, path)), `no file at ${path}`);
  assert.match(readFileSync(join(root, path), "utf8"), /Sample text/);
});

test("intake save with a fact that has no note fails with exit 1", async () => {
  const root = fixture();
  const { code, reports } = run(root, "save", "day", "Some text.", "--fact", "::no note");
  assert.equal(await code, 1);
  assert.equal(reports.length, 0);
});

test("intake save --thread closes the thread and reports the session, the line and the undo id", async () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  addThread(root, { question: "What makes a week feel light?", lens: "day" });
  const { code, reports } = run(root, "save", "day", "Free evenings.", "--thread", "feel light", "--raw", "Free evenings, mostly.");
  assert.equal(await code, 0);
  const reply = reports[0] as { session: number; line: string; closed_thread: string; undo_id: string };
  assert.equal(reply.session, 1);
  assert.equal(reply.closed_thread, "What makes a week feel light?");
  assert.match(reply.line, /^- Free evenings\. \(\[raw\]\(\.\.\/sources\/intake\/2026-11-04-session-1\.md\)\)/);
  assert.ok(reply.undo_id);
  assert.deepEqual(listThreads(root, { status: "open" }), []);
});

test("intake save with a made-up --session throws and names the right number", async () => {
  const root = fixture();
  await assert.rejects(async () => run(root, "save", "day", "Some text.", "--session", "6").code, /This is session 1\. Leave out --session/);
});
