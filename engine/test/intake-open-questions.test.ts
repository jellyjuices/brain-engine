import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { undoLast } from "../src/core/log.ts";
import { loadAll } from "../src/core/files.ts";
import { endSummary } from "../src/intake/intake-end.ts";
import { answerOpenQuestion } from "../src/intake/open-questions.ts";
import { intakePrompts } from "../src/intake/subjects.ts";
import { addThread } from "../src/intake/threads.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { intakeCommand } from "../src/interface/cli-intake.ts";
import { type CliContext, parseCli } from "../src/interface/cli-shared.ts";
import { apiBrain, apiFor } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";
const LATER = "- 2026-10-20 · open · Who can pour the base? · by qwen";
const FIRST = "- 2026-10-10 · open · Should the shed hold a workbench?";

beforeEach(() => {
  process.env.BRAIN_TODAY = "2026-11-05";
});

function brain(): string {
  const root = apiBrain();
  const path = join(root, SHED);
  writeFileSync(path, readFileSync(path, "utf8").replace("# Notes\n", `# Notes\n\n${LATER}\n${FIRST}\n- 2026-10-21 · The roof is cedar.\n`));
  return root;
}

const read = (root: string, path = SHED) => readFileSync(join(root, path), "utf8");
const askAbout = (root: string, words: string) => intakePrompts(root, words).open?.question;

function run(root: string, ...argv: string[]) {
  const { values, positionals } = parseCli(argv);
  const c: CliContext = { root, cmd: "intake", args: positionals, flags: values, interactive: false, json: () => {}, report: () => {} };
  return intakeCommand(c);
}

test("an answer about a subject brings back its oldest open question", () => {
  assert.deepEqual(intakePrompts(brain(), "the garden shed is coming along.").open, { question: "Should the shed hold a workbench?", date: "2026-10-10", subject: "Garden shed", path: SHED });
});

test("an answer about something else asks no open question", () => {
  assert.deepEqual(intakePrompts(brain(), "my mornings are calm."), { ask: undefined, offers: [] });
});

test("one open question comes back once per session, and again in the next one", () => {
  const root = brain();
  const asked = [1, 2, 3].map(() => askAbout(root, "the garden shed again."));
  endSummary(root);
  assert.deepEqual([...asked, askAbout(root, "the garden shed again.")], ["Should the shed hold a workbench?", "Who can pour the base?", undefined, "Should the shed hold a workbench?"]);
});

test("an unknown name goes first, so there is one question at a time", () => {
  const root = brain();
  const first = intakePrompts(root, "I built the garden shed with Omar.");
  assert.deepEqual([first.ask?.name, first.open], ["Omar", undefined]);
  assert.equal(askAbout(root, "I built the garden shed with Omar."), "Should the shed hold a workbench?");
});

test("a lens note can hold an open question, unless the lens is set to skip", () => {
  const root = brain();
  mkdirSync(join(root, "me"), { recursive: true });
  const note = (privacy: string) => `---\ntype: Lens\ntitle: Values\ndescription: A sample lens.\nlens: values\nprivacy: ${privacy}\n---\n\n# Notes\n\n- 2026-10-01 · open · Do I want to teach?\n\n# Intake log\n`;
  writeFileSync(join(root, "me/values.md"), note("skip"));
  assert.equal(intakePrompts(root, "calm matters.", loadAll(root), "values").open, undefined);
  writeFileSync(join(root, "me/values.md"), note("full"));
  assert.equal(intakePrompts(root, "calm matters.", loadAll(root), "values").open?.question, "Do I want to teach?");
});

test("an answer closes the line, adds a dated note line, and one undo takes both back", () => {
  const root = brain();
  const before = read(root);
  answerOpenQuestion(root, { note: "garden shed", question: "workbench", answer: "Yes, a small one." });
  assert.match(read(root), /- 2026-10-10 · done 2026-11-05 · Should the shed hold a workbench\?\n/);
  assert.match(read(root), /- 2026-11-05 · Yes, a small one\./);
  assert.ok(read(root).includes(LATER), "the other question changed");
  undoLast(root);
  assert.equal(read(root), before);
});

test("no answer only marks the question done", () => {
  const root = brain();
  answerOpenQuestion(root, { note: SHED, question: "Who can pour the base?" });
  assert.match(read(root), /- 2026-10-20 · done 2026-11-05 · Who can pour the base\? · by qwen/);
  assert.doesNotMatch(read(root), /- 2026-11-05 ·/);
});

test("words that match no question, two questions or no note change nothing", () => {
  const root = brain();
  const before = read(root);
  assert.throws(() => answerOpenQuestion(root, { note: SHED, question: "roof", answer: "x" }), /No open question/);
  assert.throws(() => answerOpenQuestion(root, { note: SHED, question: "?", answer: "x" }), /Use more words/);
  assert.throws(() => answerOpenQuestion(root, { note: "nowhere", question: "?", answer: "x" }), /No note matches/);
  assert.equal(read(root), before);
});

test("an agent's save gives an open question back, and POST /api/intake/answer closes it", async (t) => {
  const root = brain();
  addThread(root, { question: "What fills your week?", lens: "now" });
  const api = await apiFor(t, root);
  const agent = issueAgentToken(api.agentFile);
  const saved = await api.call("POST", "/api/intake/save", { lens: "now", question: "What fills your week?", line: "The garden shed." }, agent);
  assert.equal(saved.data.open_question.question, "Should the shed hold a workbench?");
  const closed = await api.call("POST", "/api/intake/answer", { path: SHED, question: saved.data.open_question.question, answer: "Yes." }, agent);
  assert.equal(closed.status, 200);
  assert.match(read(root), /done 2026-11-05 · Should the shed hold a workbench/);
});

test("the app's save answers as before, with no open question", async (t) => {
  const root = brain();
  addThread(root, { question: "What fills your week?", lens: "now" });
  const api = await apiFor(t, root);
  const saved = await api.call("POST", "/api/intake/save", { lens: "now", question: "What fills your week?", line: "The garden shed." });
  assert.deepEqual([saved.status, saved.data.path, saved.data.open_question], [200, "me/now.md", undefined]);
});

test("POST /api/intake/answer refuses a path outside the notes", async (t) => {
  const api = await apiFor(t, brain());
  assert.equal((await api.call("POST", "/api/intake/answer", { path: "sources/x.md", question: "x" })).status, 403);
});

test("brain intake answer closes a question, and needs one", async () => {
  const root = brain();
  assert.equal(await run(root, "answer", SHED, "Yes.", "--question", "workbench"), 0);
  assert.match(read(root), /done 2026-11-05/);
  assert.equal(await run(root, "answer", SHED, "Yes."), 1);
});
