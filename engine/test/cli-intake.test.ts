import { afterEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readSettings, stagesDone } from "../src/intake/lenses.ts";
import { addThread, listThreads } from "../src/intake/threads.ts";
import { intakeStatus } from "../src/intake/intake-status.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { threadCommand } from "../src/interface/cli-thread.ts";
import { intakeCommand } from "../src/interface/cli-intake.ts";
import { type CliContext, parseCli } from "../src/interface/cli-shared.ts";
import { makeBrain, STARTER } from "./fixture.ts";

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
  return runAs("intake", intakeCommand, root, argv);
}

function runAs(cmd: string, command: (c: CliContext) => Promise<number> | number, root: string, argv: string[]) {
  const reports: unknown[] = [];
  const { values, positionals } = parseCli(argv);
  const c: CliContext = {
    root,
    cmd,
    args: positionals,
    flags: values,
    interactive: false,
    json: (v) => reports.push(v),
    report: (data) => reports.push(data),
  };
  return { code: command(c), reports };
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

function printed(t: TestContext, stream: NodeJS.WriteStream, call: () => Promise<number> | number) {
  const lines: string[] = [];
  const spy = t.mock.method(stream, "write", (chunk: string) => (lines.push(chunk), true));
  const code = call();
  spy.mock.restore();
  return { code, text: lines.join("") };
}

function withStages(): string {
  const root = fixture();
  const skill = ".claude/skills/intake";
  mkdirSync(join(root, skill), { recursive: true });
  cpSync(join(STARTER, skill, "stages.md"), join(root, skill, "stages.md"));
  return root;
}

test("intake status gives the current stage, the open thread count and the last question", async () => {
  const root = fixture();
  assert.equal(intakeStatus(root).lastQuestion, undefined);
  saveLensAnswer(root, "day", "Woke up at 7.", { raw: "I woke up at seven.", question: "Walk me through yesterday." });
  addThread(root, { question: "What would a lighter week look like?", lens: "day" });
  const { code, reports } = run(root, "status");
  assert.equal(await code, 0);
  const s = reports[0] as ReturnType<typeof intakeStatus>;
  assert.deepEqual([s.current, s.openThreads, s.lastQuestion], [{ n: 0, name: "Set up" }, 1, { text: "Walk me through yesterday.", lens: "day" }]);
});

test("intake stage prints only that row and its module", async (t) => {
  const { code, text } = printed(t, process.stdout, () => run(withStages(), "stage", "9").code);
  assert.equal(await code, 0);
  assert.match(text, /^\| 9 \| identity/m);
  assert.match(text, /- \*\*Identity\./);
  assert.doesNotMatch(text, /\| 8 \||\| 10 \||Body\./);
});

test("intake stage with a number out of range, not a whole number or missing names the valid range", async (t) => {
  const root = withStages();
  const { text } = printed(t, process.stderr, () => {
    for (const args of [["99"], ["x"], ["2.5"], []]) run(root, "stage", ...args);
    return 0;
  });
  assert.equal(text.match(/0 to 12/g)?.length, 4);
});

test("intake track work saves the track, and no value exits 1", async () => {
  const root = fixture();
  assert.equal(await run(root, "track", "work").code, 0);
  assert.equal(intakeStatus(root).track, "work");
  assert.equal(await run(root, "track").code, 1);
});

test("thread list caps at 10 and says how many more, and --all shows all", async (t) => {
  const root = fixture();
  for (let i = 1; i <= 17; i++) addThread(root, { question: `Question number ${i}`, lens: "day" });
  const list = (...args: string[]) => printed(t, process.stdout, () => runAs("thread", threadCommand, root, ["list", ...args]).code).text.trim().split("\n");
  const capped = list();
  assert.deepEqual([capped.length, list("--all").length], [11, 17]);
  assert.match(capped[10], /and 7 more/);
});
