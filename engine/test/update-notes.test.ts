import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { capture } from "../src/capture/actions.ts";
import { changeFiles } from "../src/core/log.ts";
import { LOG_FILE } from "../src/core/notes.ts";
import { readUpdate } from "../src/core/updates.ts";
import { saveNotes, takeBack } from "../src/update/notes-history.ts";
import { saveRun } from "../src/update/run-state.ts";
import { runUpdate, runWaiting, startUpdate } from "../src/update/update.ts";
import { bad, linkOf, NEW, ok, OLD, writeRelease } from "./update-fake.ts";
import { INSTALLED, makeWorld, MIGRATED, type World } from "./update-world.ts";

const NOTE = "areas/health.md";

const logLines = (w: World) => readFileSync(join(w.root, LOG_FILE), "utf8").trim().split("\n");

const migrateWithLog = (w: World) => changeFiles(w.root, [NOTE], "migrate", () => w.addToNote(MIGRATED));

function watchLink(w: World): string[] {
  const early: string[] = [];
  const run = w.fake.run;
  w.fake.run = (cmd, args, opts) => {
    if (linkOf(w.base) === NEW && !w.note().includes(MIGRATED)) early.push([cmd, ...args].join(" "));
    return run(cmd, args, opts);
  };
  return early;
}

test("the new version is in use only while the notes are changed, on the way in and on the way back", async (t) => {
  const good = makeWorld(t);
  const early = watchLink(good);
  assert.equal((await runUpdate(good.root, NEW, good.opts)).state, "done");
  assert.deepEqual(early, []);

  const broken = makeWorld(t);
  broken.broken.add(NEW);
  const late = watchLink(broken);
  assert.equal((await runUpdate(broken.root, NEW, broken.opts)).state, "failed");
  assert.deepEqual(late, []);
  assert.ok(!broken.note().includes(MIGRATED));
});

test("the way back uses the old version before the notes go back", async (t) => {
  const w = makeWorld(t);
  w.broken.add(NEW);
  const git = w.fake.answers.git;
  const links: string[] = [];
  w.fake.answers.git = (args) => {
    if (args.includes("revert")) links.push(linkOf(w.base));
    return git(args);
  };
  await runUpdate(w.root, NEW, w.opts);
  assert.deepEqual(links, [OLD]);
});

test("a run that died after the notes changed reads as failed, and the next update runs every step", async (t) => {
  const w = makeWorld(t);
  const node = w.fake.answers.node;
  let link = "";
  w.fake.answers.node = (args) => ((link = linkOf(w.base)), node(args));
  writeRelease(join(w.base, "releases", NEW), NEW);
  w.addToNote(MIGRATED);
  w.loaded.clear();
  saveRun(w.root, { to: NEW, step: "migrate", state: "running", passed: ["download", "install"] });
  assert.equal(readUpdate(w.root, w.opts.engine).run?.state, "failed");
  startUpdate(w.root, NEW, w.opts);
  assert.equal((await runWaiting(w.root, w.opts))?.state, "done");
  assert.equal(link, OLD);
  assert.deepEqual(w.saved().passed, ["download", "install", "migrate", "restart", "check", "app"]);
  assert.equal(linkOf(w.base), NEW);
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
});

test("when no commit works after the migration, the reason says that the notes kept its changes", async (t) => {
  const w = makeWorld(t);
  const { git, node } = w.fake.answers;
  let migrated = false;
  w.fake.answers.node = (args) => ((migrated = true), node(args));
  w.fake.answers.git = (args) => (migrated && args.includes("commit") ? bad("index.lock exists") : git(args));
  const done = await runUpdate(w.root, NEW, w.opts);
  assert.equal(done.state, "failed");
  assert.match(done.reason!, /some notes kept its changes/);
  assert.ok(w.note().includes(MIGRATED));
  assert.equal(linkOf(w.base), OLD);
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
});

for (const before of [0, 1]) {
  test(`an add on the new version does not stop the way back, with ${before} lines in the log before it`, async (t) => {
    const w = makeWorld(t);
    if (before) capture(w.root, { text: "Before the update" });
    w.broken.add(NEW);
    w.fake.answers.node = () => (migrateWithLog(w), ok());
    const health = w.fake.fetch;
    let add = "";
    w.fake.fetch = (async (...args: Parameters<typeof fetch>) => {
      if (linkOf(w.base) === NEW && !add) add = capture(w.root, { text: "Call the roofer" }).path;
      return health(...args);
    }) as typeof fetch;
    const done = await runUpdate(w.root, NEW, w.opts);
    assert.equal(done.reason, "The new version did not start.");
    assert.ok(!w.note().includes(MIGRATED));
    assert.match(readFileSync(join(w.root, add), "utf8"), /Call the roofer/);
    assert.equal(logLines(w).length, before + 2);
    assert.equal(w.git("status", "--porcelain"), "");
    assert.match(w.git("log", "--format=%B", "-1"), /^Revert "Change the notes/);
    assert.doesNotMatch(w.git("log", "--format=%B", "-1"), /Conflicts/);
    assert.equal(existsSync(join(w.root, ".git", "REVERT_HEAD")), false);
  });
}

test("a migration that wrote only the log goes back with no error", (t) => {
  const w = makeWorld(t);
  const addLine = (line: string) => {
    appendFileSync(join(w.root, LOG_FILE), `${line}\n`);
    return saveNotes(w.root, line, w.fake)!;
  };
  addLine('{"msg":"before"}');
  const commit = addLine('{"msg":"migrate"}');
  addLine('{"msg":"later"}');
  assert.equal(takeBack(w.root, commit, w.fake), true);
  assert.equal(logLines(w).length, 3);
});

test("a note that changed again after the migration stops the way back, and nothing is half done", (t) => {
  const w = makeWorld(t);
  migrateWithLog(w);
  const commit = saveNotes(w.root, "migrated", w.fake)!;
  changeFiles(w.root, [NOTE], "edit", () => w.addToNote("Written after it.\n"));
  saveNotes(w.root, "later", w.fake);
  const note = w.note();
  const head = w.git("rev-parse", "HEAD");
  assert.equal(takeBack(w.root, commit, w.fake), false);
  assert.deepEqual([w.note(), w.git("rev-parse", "HEAD"), w.git("status", "--porcelain")], [note, head, ""]);
  assert.equal(logLines(w).length, 2);
});
