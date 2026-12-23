import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { undoLast } from "../src/core/log.ts";
import { record } from "../src/intake/subjects.ts";
import { intakeCommand } from "../src/interface/cli-intake.ts";
import { type CliContext, parseCli } from "../src/interface/cli-shared.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

const SHED = "things/shed.md";
const OLD = "areas/.keep.md";

function note(root: string, path: string, lines: string[]) {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(
    join(root, path),
    `---\ntype: Thing\ntitle: Shed\n---\n\n# Notes\n\n${lines.join("\n")}\n`,
  );
}

const talk = (root: string, path: string) =>
  record(root, { kind: "named", subject: "Shed", text: "", path });

function fixture(lines: string[], path = SHED): string {
  process.env.BRAIN_TODAY = "2026-12-23";
  const root = makeBrain();
  note(root, path, lines);
  talk(root, path);
  return root;
}

const read = (root: string, path = SHED) => readFileSync(join(root, path), "utf8");

async function run(root: string, ...argv: string[]) {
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
  return { code: await intakeCommand(c), reports };
}

interface Question {
  id: string;
  path: string;
  text: string;
}

const questions = async (root: string) =>
  ((await run(root, "status")).reports[0] as { openQuestions: Question[] }).openQuestions;

const answer = (root: string, id: string) =>
  run(root, "save", "day", "Yes, along the north wall.", "--revisits", id);

const BENCH = "- 2026-12-10 · open · Should the shed hold a workbench? · by qwen";

test("status lists the open questions of the subjects this session talks about", async () => {
  const root = fixture([BENCH, "- 2026-12-11 · done 2026-12-12 · Is the roof sound?"]);
  note(root, "things/car.md", ["- 2026-12-10 · open · Sell the car?"]);
  const list = await questions(root);
  assert.deepEqual(
    list.map((q) => [q.path, q.text]),
    [[SHED, "Should the shed hold a workbench?"]],
  );
  assert.match(list[0].id, /^q-[0-9a-f]{8}$/);
});

test("no talk gives an empty list", async () => {
  process.env.BRAIN_TODAY = "2026-12-23";
  const root = makeBrain();
  note(root, SHED, [BENCH]);
  assert.deepEqual(await questions(root), []);
});

test("a question in an archived note or marked hard is not asked", async () => {
  const archived = fixture([BENCH], ".archive/shed.md");
  assert.deepEqual(await questions(archived), []);
  const hard = fixture(["- 2026-12-10 · open · Why did it end? · hard"], OLD);
  assert.deepEqual(await questions(hard), []);
});

test("an answer closes the line, and one undo opens it again", async () => {
  const root = fixture([BENCH]);
  const before = read(root);
  const [q] = await questions(root);
  const { reports } = await answer(root, q.id);
  assert.match(
    read(root),
    /^- 2026-12-10 · done 2026-12-23 · Should the shed hold a workbench\? · by qwen$/m,
  );
  const reply = reports[0] as { closed_question: string };
  assert.equal(reply.closed_question, "Should the shed hold a workbench?");
  assert.deepEqual(await questions(root), []);
  undoLast(root);
  assert.equal(read(root), before);
});

test("two equal questions in one note are asked once and close together", async () => {
  const root = fixture([BENCH, BENCH]);
  const list = await questions(root);
  assert.equal(list.length, 1);
  await answer(root, list[0].id);
  assert.doesNotMatch(read(root), / · open · /);
  assert.equal(read(root).match(/· done 2026-12-23 ·/g)?.length, 2);
});

test("a question that changed or is done gives a plain error and saves nothing", async () => {
  const root = fixture([BENCH]);
  const [q] = await questions(root);
  note(root, SHED, ["- 2026-12-10 · done 2026-12-20 · Should the shed hold a workbench?"]);
  const before = read(root);
  await assert.rejects(answer(root, q.id), /changed or is gone since you read it/);
  assert.equal(read(root), before);
  assert.throws(() => read(root, "me/day.md"));
});

test("a question id takes no --held or --changed", async () => {
  const root = fixture([BENCH]);
  const [q] = await questions(root);
  const { code } = await run(root, "save", "day", "Yes.", "--revisits", q.id, "--held");
  assert.equal(code, 1);
  assert.match(read(root), / · open · /);
});
