import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { nextQuestions } from "../src/intake/intake-next.ts";
import { setLensPrivacy, STAGES } from "../src/intake/lenses.ts";
import { writeSettings } from "../src/intake/settings.ts";
import { startQuestion } from "../src/intake/stage-files.ts";
import { addThread, updateThread } from "../src/intake/threads.ts";
import { findTool, runTool } from "../src/interface/mcp/tools.ts";
import { makeBrain, STARTER } from "./fixture.ts";

const SKILL = ".claude/skills/intake";
const YESTERDAY = "Walk me through yesterday, from waking up.";
const COMMUTE = "What made-up road do you take to work?";

function skillBrain(files = ["stages.md", "stages-work.md"]): string {
  const root = makeBrain();
  mkdirSync(join(root, SKILL), { recursive: true });
  for (const file of files) cpSync(join(STARTER, SKILL, file), join(root, SKILL, file));
  return root;
}

function finish(root: string, keys: string[]): void {
  writeSettings(root, { stages_done: Object.fromEntries(keys.map((key) => [key, "2026-11-01"])) });
}

function phase(root: string, track: "self" | "work", key: string): string[] | undefined {
  return nextQuestions(root).tracks?.[track].find((p) => p.key === key)?.questions.map((q) => q.question);
}

test("a new brain gives 7 self phases and 10 work phases, each with its first question", () => {
  const { track, tracks } = nextQuestions(skillBrain());
  assert.equal(track, "self");
  assert.deepEqual(tracks?.self.map((p) => p.questions.length), Array(7).fill(1));
  assert.deepEqual(tracks?.work.map((p) => p.questions.length), Array(10).fill(1));
  assert.deepEqual(tracks?.self[0], { key: "dump", name: "Brain dump", questions: [{ question: "What is on your mind? Type anything, one per line.", stage: "dump" }] });
  assert.deepEqual(tracks?.work[2], { key: "work-day", name: "Work day", questions: [{ question: "Walk me through your last work day, from the first message.", lens: "day", privacy: "full", stage: "work-day" }] });
});

test("a done stage gives no first question and keeps its saved questions, in both tracks", () => {
  const root = skillBrain();
  addThread(root, { question: COMMUTE, lens: "day" });
  finish(root, ["day"]);
  assert.deepEqual(phase(root, "self", "day"), [COMMUTE]);
  assert.deepEqual(phase(root, "work", "work-day"), ["Walk me through your last work day, from the first message.", COMMUTE]);
});

test("saved questions of a lens that two phases share show in the first phase only", () => {
  const root = skillBrain();
  addThread(root, { question: "What made-up place calms you?", lens: "now" });
  assert.deepEqual([phase(root, "self", "now")?.length, phase(root, "self", "context")?.length], [2, 1]);
});

test("a lens at skip gives no first question and no saved question", () => {
  const root = skillBrain();
  addThread(root, { question: COMMUTE, lens: "day" });
  setLensPrivacy(root, "day", "skip");
  assert.deepEqual([phase(root, "self", "day"), phase(root, "work", "work-day")], [[], []]);
});

const asked = [
  {
    why: "a saved question with the same words that was skipped",
    ask: (root: string) => {
      addThread(root, { question: YESTERDAY.toUpperCase(), lens: "day" });
      updateThread(root, YESTERDAY, { status: "parked" });
    },
  },
  {
    why: "a raw talk with other spacing and letter case",
    ask: (root: string) => {
      mkdirSync(join(root, "sources/intake"), { recursive: true });
      writeFileSync(join(root, "sources/intake/2026-11-04.md"), "# Intake 2026-11-04\n\n## 09:10 · day\n\n**Q:** walk me  through yesterday,\nfrom waking up.\n\n**A:** Slow.\n");
    },
  },
];

for (const c of asked) {
  test(`the first question does not wait after ${c.why}`, () => {
    const root = skillBrain();
    c.ask(root);
    assert.deepEqual(phase(root, "self", "day"), []);
  });
}

test("when no question waits in either track, self also holds stages 8 to 11", () => {
  const root = skillBrain();
  finish(root, STAGES.filter((s) => s.track === "work" || s.n <= 7).map((s) => s.key));
  const { tracks } = nextQuestions(root);
  assert.deepEqual(tracks?.self.slice(7).map((p) => [p.key, p.questions.length]), [["story", 1], ["identity", 1], ["future", 1], ["mindset", 1]]);
  assert.equal(tracks?.work.length, 10);
});

const threadsOnly = [
  { why: "no stage files", make: () => makeBrain() },
  { why: "only the self stage file", make: () => skillBrain(["stages.md"]) },
  {
    why: "a settings file that is not valid JSON",
    make: () => {
      const root = skillBrain();
      mkdirSync(join(root, ".brain"), { recursive: true });
      writeFileSync(join(root, ".brain/settings.json"), "{ track: ");
      return root;
    },
  },
];

for (const c of threadsOnly) {
  test(`with ${c.why} the reply holds only the threads`, () => {
    const root = c.make();
    addThread(root, { question: COMMUTE, lens: "day" });
    assert.deepEqual(nextQuestions(root), { threads: [{ question: COMMUTE, lens: "day", privacy: "full" }] });
  });
}

test("the MCP tool intake_next still gives the open questions as threads", async () => {
  const root = skillBrain();
  addThread(root, { question: COMMUTE, lens: "day" });
  const reply = (await runTool(findTool("intake_next")!, {}, root, join(root, "agent-token"))) as { threads: unknown };
  assert.deepEqual(reply.threads, [{ question: COMMUTE, lens: "day", privacy: "full" }]);
});

const HEADER = "| Stage | Starts with | Notes |";
const cells = [
  { why: "curly quotes around straight quotes", lines: [HEADER, "| 3 | “What does \"home\" mean?” Then rate it. | |"], want: 'What does "home" mean?' },
  { why: "a padded row and an escaped pipe", lines: [HEADER, '| 3     | Ask "Work \\| rest?" | |'], want: "Work | rest?" },
  { why: "no quoted text in the column, only in the next one", lines: [HEADER, '| 3 | Ask about the day. | "Not this one" |'], want: undefined },
  { why: "a row that is gone", lines: [HEADER, '| 4 | "Who matters?" | |'], want: undefined },
  { why: "a table with no such column", lines: ["| Stage | Notes |", '| 3 | "Not this one" |'], want: undefined },
];

for (const c of cells) test(`the first question from ${c.why}`, () => assert.equal(startQuestion(c.lines, "3"), c.want));
