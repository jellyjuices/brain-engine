import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { undoLast } from "../src/core/log.ts";
import { saveAnswer } from "../src/intake/answer.ts";
import { endSummary } from "../src/intake/intake-end.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { sessionNumber } from "../src/intake/session-number.ts";
import { addThread, listThreads } from "../src/intake/threads.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

const SAM = "people/sam-sample.md";
const SAM_BODY = "# Who\n\nA friend from school. Always platonic.\n\n# To-dos\n\n# Notes\n\n- 2026-11-01 · Likes tea.\n";

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n');
  writeFileSync(join(root, SAM), `---\ntype: Person\ntitle: Sam Sample\ndescription: School friend.\n---\n\n${SAM_BODY}`);
  process.env.BRAIN_TODAY = "2026-11-04";
  return root;
}

const read = (root: string, rel: string) => readFileSync(join(root, rel), "utf8");

test("the save picks the session number: 1 on a fresh brain, the same all day, the next one on a new day", () => {
  const root = fixture();
  assert.equal(saveAnswer(root, "day", "Mornings are slow.", { raw: "My mornings are slow." }).session, 1);
  assert.equal(saveAnswer(root, "day", "Evenings are fast.").session, 1);
  process.env.BRAIN_TODAY = "2026-11-05";
  const reply = saveAnswer(root, "day", "I walk at noon.", { raw: "I walk at noon." });
  assert.equal(reply.session, 2);
  assert.equal(reply.raw, "sources/intake/2026-11-05-session-2.md");
});

test("a new day counts on from the highest session, in a raw file or in a lens note", () => {
  const root = fixture();
  mkdirSync(join(root, "sources", "intake"), { recursive: true });
  writeFileSync(join(root, "sources", "intake", "2026-10-01-session-7.md"), "# Intake\n");
  assert.equal(sessionNumber(root), 8);
  saveLensAnswer(root, "now", "Busy.", { session: 12 });
  process.env.BRAIN_TODAY = "2026-11-05";
  assert.equal(sessionNumber(root), 13);
});

test("a session number from the agent that is not this session is refused, and nothing is saved", () => {
  const root = fixture();
  mkdirSync(join(root, "sources", "intake"), { recursive: true });
  writeFileSync(join(root, "sources", "intake", "2026-10-01-session-6.md"), "# Intake\n");
  assert.throws(() => saveAnswer(root, "day", "Mornings are slow.", { session: 6, raw: "Slow." }), /This is session 7/);
  assert.equal(existsSync(join(root, "me", "day.md")), false);
  assert.equal(read(root, "sources/intake/2026-10-01-session-6.md"), "# Intake\n");
});

test("an answer to a question that is an open thread closes that thread, in any case of letters", () => {
  const root = fixture();
  addThread(root, { question: "What makes a week feel light?", lens: "wellbeing" });
  addThread(root, { question: "What makes a week feel heavy?", lens: "wellbeing" });
  const reply = saveAnswer(root, "day", "Free evenings.", { question: "what makes a week feel light?" });
  assert.equal(reply.closed_thread, "What makes a week feel light?");
  assert.deepEqual(listThreads(root, { status: "open" }).map((t) => t.question), ["What makes a week feel heavy?"]);
});

test("--thread closes the thread by a few words and keeps the thread's exact question in the raw talk", () => {
  const root = fixture();
  addThread(root, { question: "What makes a week feel light?", lens: "day" });
  const reply = saveAnswer(root, "day", "Free evenings.", { thread: "feel light", question: "My own words", raw: "Free evenings, mostly." });
  assert.equal(reply.closed_thread, "What makes a week feel light?");
  assert.match(read(root, reply.raw!), /\*\*Q:\*\* What makes a week feel light\?/);
  assert.throws(() => saveAnswer(root, "day", "More.", { thread: "no such thread" }), /No thread matches/);
});

test("a question with no thread saves as before", () => {
  const root = fixture();
  const reply = saveAnswer(root, "day", "Free evenings.", { question: "A fresh question?" });
  assert.equal(reply.closed_thread, undefined);
  assert.match(read(root, "me/day.md"), /Free evenings\./);
});

test("a fact in the save lands in the subject note with the raw link, and one undo puts everything back", () => {
  const root = fixture();
  addThread(root, { question: "Who saw all of you last?", lens: "people" });
  const before = read(root, SAM);
  const reply = saveAnswer(root, "people", "Sam was the last one who saw all of me.", {
    raw: "Sam. We went back and forth for 6 months.",
    question: "Who saw all of you last?",
    facts: [{ into: "sam-sample", text: "We went back and forth for 6 months." }],
  });
  assert.match(read(root, SAM), /- 2026-11-04 · We went back and forth for 6 months\. \(\[raw\]\(\.\.\/sources\/intake\/2026-11-04-session-1\.md\)\)/);
  assert.equal(reply.subjects[0].fact_added, true);
  assert.deepEqual(reply.next, []);
  assert.ok(reply.undo_id);
  undoLast(root, reply.undo_id);
  assert.equal(read(root, SAM), before);
  assert.equal(existsSync(join(root, reply.raw!)), false);
  assert.doesNotMatch(read(root, "me/people.md"), /saw all of me/);
  assert.equal(listThreads(root, { status: "open" }).length, 1);
});

test("a fact for a note that does not exist saves nothing", () => {
  const root = fixture();
  assert.throws(() => saveAnswer(root, "people", "A line.", { facts: [{ into: "nobody-here", text: "A fact." }] }), /No note matches/);
  assert.equal(existsSync(join(root, "me", "people.md")), false);
});

test("the reply shows the saved line with its link, what the subject's note says, and the next step", () => {
  const root = fixture();
  const reply = saveAnswer(root, "people", "Sam Sample and I dated for 6 months.");
  assert.match(reply.line, /^- \[Sam Sample\]\(\.\.\/people\/sam-sample\.md\) and I dated for 6 months\./);
  assert.deepEqual(reply.subjects.map((s) => [s.name, s.path, s.fact_added]), [["Sam Sample", SAM, false]]);
  assert.match(reply.subjects[0].says[0], /School friend\. A friend from school\. Always platonic\./);
  assert.match(reply.subjects[0].says[1], /Likes tea\./);
  assert.match(reply.next[0], /Sam Sample is named, and its note got nothing\..*brain intake fact people\/sam-sample\.md.*ask which is true now/);
});

test("a line that names no subject has no next step", () => {
  const root = fixture();
  assert.deepEqual(saveAnswer(root, "day", "mornings are slow.").next, []);
});

test("the end of a session lists a subject that was named and got nothing, but not one that got a fact", () => {
  const root = fixture();
  saveAnswer(root, "people", "Sam Sample and I dated.");
  saveAnswer(root, "people", "Sam Sample left in May.");
  const end = endSummary(root);
  assert.deepEqual(end.unfiled, [{ name: "Sam Sample", path: SAM, answers: 2 }]);
  assert.match(end.text.join("\n"), /Named, with nothing added to the note: Sam Sample \(people\/sam-sample\.md, 2 answers\)/);
  saveAnswer(root, "people", "Sam Sample came back.", { facts: [{ into: SAM, text: "Came back in June." }] });
  assert.deepEqual(endSummary(root).unfiled, []);
});

test("a new answer goes under the intake log, not under a section that comes after it", () => {
  const root = fixture();
  saveAnswer(root, "day", "First line.");
  writeFileSync(join(root, "me", "day.md"), `${read(root, "me/day.md").trimEnd()}\n\n# Notes\n\n- 2026-11-04 · A note from a helper.\n`);
  saveAnswer(root, "day", "Second line.");
  process.env.BRAIN_TODAY = "2026-11-05";
  saveAnswer(root, "day", "Third line.");
  const body = read(root, "me/day.md");
  const at = (s: string) => body.indexOf(s);
  assert.ok(at("First line.") < at("Second line.") && at("Second line.") < at("## 2026-11-05 session 2"), body);
  assert.ok(at("Third line.") < at("# Notes"), body);
  assert.equal(body.match(/^## 2026-11-04 session 1$/gm)?.length, 1);
});
