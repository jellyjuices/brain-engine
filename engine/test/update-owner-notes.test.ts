import { type TestContext, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { changeFiles, readLog } from "../src/core/log.ts";
import { filesLoggedAfter, saveFiles } from "../src/update/notes-history.ts";
import { runUpdate } from "../src/update/update.ts";
import { bad, NEW, ok } from "./update-fake.ts";
import { makeWorld, MIGRATED, type World } from "./update-world.ts";

const OWNER_NOTE = "areas/home.md";
const OWNER_WORDS = "Typed in an editor during the update.\n";

const run = (w: World) => runUpdate(w.root, NEW, w.opts);
const text = (w: World, path: string) => readFileSync(join(w.root, path), "utf8");
const write = (w: World, path: string, words: string) => writeFileSync(join(w.root, path), words);
const filesIn = (w: World, commit: string) => w.git("show", "--format=", "--name-status", "--no-renames", commit).split("\n").map((line) => line.replace("\t", " "));

function worldWithTyping(t: TestContext): World {
  const w = makeWorld(t);
  write(w, OWNER_NOTE, "Before.\n");
  const node = w.fake.answers.node;
  w.fake.answers.node = (args) => {
    write(w, OWNER_NOTE, OWNER_WORDS);
    write(w, "inbox/typed.md", OWNER_WORDS);
    return node(args);
  };
  return w;
}

test("the commit after the notes change leaves out what the owner saved in those seconds", async (t) => {
  const w = worldWithTyping(t);
  assert.equal((await run(w)).state, "done");
  assert.deepEqual(filesIn(w, "HEAD"), ["A .log.jsonl", "M areas/health.md"]);
  assert.equal(text(w, OWNER_NOTE), OWNER_WORDS);
  assert.deepEqual(w.git("diff", "--name-only"), OWNER_NOTE);
  assert.deepEqual(w.git("ls-files", "--others", "--exclude-standard"), "inbox/typed.md");
});

test("a roll back keeps what the owner saved while the notes changed", async (t) => {
  const w = worldWithTyping(t);
  w.broken.add(NEW);
  assert.equal((await run(w)).reason, "The new version did not start.");
  assert.ok(!w.note().includes(MIGRATED));
  assert.deepEqual([text(w, OWNER_NOTE), text(w, "inbox/typed.md")], [OWNER_WORDS, OWNER_WORDS]);
  assert.equal(w.git("status", "--porcelain"), "");
});

test("a commit that fails once still keeps what the owner saved", async (t) => {
  const w = worldWithTyping(t);
  const git = w.fake.answers.git;
  const locks = [bad("index.lock exists")];
  w.fake.answers.git = (args) => (args.includes(`Change the notes for version ${NEW}`) && locks.pop()) || git(args);
  assert.match((await run(w)).reason!, /could not be saved/);
  assert.ok(!w.note().includes(MIGRATED));
  assert.deepEqual([text(w, OWNER_NOTE), text(w, "inbox/typed.md")], [OWNER_WORDS, OWNER_WORDS]);
});

test("a migration that changes nothing makes no commit, also when the owner saves a note", async (t) => {
  const w = worldWithTyping(t);
  w.fake.answers.node = () => (write(w, OWNER_NOTE, OWNER_WORDS), changeFiles(w.root, ["areas/health.md"], "migrate", () => {}), ok());
  assert.equal((await run(w)).state, "done");
  assert.equal(w.git("log", "--format=%s", "-1"), `Before the update to version ${NEW}`);
  assert.equal(text(w, OWNER_NOTE), OWNER_WORDS);
});

test("a file that the migration moved, made or deleted is in the commit, and what the owner staged stays staged", (t) => {
  const w = makeWorld(t);
  const old = ["goals/[old] año.md", "goals/gone.md"];
  mkdirSync(join(w.root, "goals"), { recursive: true });
  for (const path of [...old, OWNER_NOTE]) write(w, path, "Before.\n");
  w.git("add", "-A");
  w.git("commit", "-q", "-m", "before");
  const count = readLog(w.root).length;
  write(w, OWNER_NOTE, OWNER_WORDS);
  w.git("add", OWNER_NOTE);
  changeFiles(w.root, [...old, "goals/new.md", "goals/made.md"], "migrate", () => {
    renameSync(join(w.root, old[0]), join(w.root, "goals/new.md"));
    unlinkSync(join(w.root, old[1]));
    write(w, "goals/made.md", "Made.\n");
  });
  const commit = saveFiles(w.root, filesLoggedAfter(w.root, count), "migrated", w.fake)!;
  w.git("config", "core.quotepath", "false");
  assert.deepEqual(filesIn(w, commit).filter((line) => !line.includes(".log")), ['D goals/[old] año.md', "D goals/gone.md", "A goals/made.md", "A goals/new.md"]);
  assert.equal(w.git("status", "--porcelain"), `M  ${OWNER_NOTE}`);
  assert.equal(existsSync(join(w.root, old[0])), false);
});

test("a file name that git spells in another form is still in the commit", (t) => {
  const w = makeWorld(t);
  const path = "areas/an\u0303o.md";
  w.git("config", "core.precomposeunicode", "true");
  changeFiles(w.root, [path], "migrate", () => write(w, path, "Made.\n"));
  assert.ok(saveFiles(w.root, filesLoggedAfter(w.root, 0), "migrated", w.fake));
  assert.equal(w.git("status", "--porcelain"), "");
});
