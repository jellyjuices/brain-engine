import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, good, helperOn, MODEL } from "./helper-fake.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";
import { listJobs } from "../src/helper/store.ts";
import { readNote } from "../src/core/files.ts";
import { undoLast } from "../src/core/log.ts";
import { apiBrain } from "./api-helpers.ts";

const FILE = "resources/shed-plan.md";
const BODY = "Notes for the garden shed.\nBuy cedar boards before Friday.\nAlex Sample has the permit forms.\n";
const BY = `by ${MODEL}`;

const plans = { question: "What would make the shed feel finished?", lens: "future", from: "Buy cedar boards before Friday" };
const people = { question: "Who helps you with the shed?", lens: "people", from: "Alex Sample has the permit forms" };
const invented = { question: "Why did you quit?", lens: "story", from: "I quit last year" };

function seed(body = BODY): string {
  const root = apiBrain();
  writeFileSync(join(root, FILE), `---\ntype: Note\ntitle: Shed plan\ndescription: A file.\nasks: [intake]\n---\n\n${body}`);
  mkdirSync(join(root, "me"), { recursive: true });
  return root;
}

async function run(t: { after: (fn: () => void) => void }, replies: unknown[], body = BODY) {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(...replies);
  const root = seed(body);
  startJobs(root);
  await idleJobs(root);
  return { root, fake, job: listJobs(root)[0] };
}

const after = (root: string) => readFileSync(join(root, FILE), "utf8").split("# Intake")[1];
const asks = (root: string) => readNote(root, FILE).meta.asks;

test("questions writes a # Intake list on the file, each line with its lens and the model, and takes the ask off", async (t) => {
  const { root, job } = await run(t, [good({ questions: [plans, people] })]);
  assert.deepEqual(
    [job.state, after(root), asks(root), job.result?.counts.questions],
    ["done", `\n\n- What would make the shed feel finished? · lens future · ${BY}\n- Who helps you with the shed? · lens people · ${BY}\n`, undefined, 2],
  );
});

test("questions leaves out a question whose quote is not in the file", async (t) => {
  const { root, job } = await run(t, [good({ questions: [plans, invented] })]);
  assert.deepEqual([job.result?.counts.questions, job.result?.counts.no_quote, after(root).includes("quit")], [1, 1, false]);
});

test("a reply with a lens that is not listed is read again, then the job fails", async (t) => {
  const odd = { ...plans, lens: "secrets" };
  const { root, job } = await run(t, [good({ questions: [odd] }), good({ questions: [odd] })]);
  assert.deepEqual([job.state, job.reason, asks(root)], ["failed", "The helper's answer could not be read.", ["intake"]]);
});

test("a reply with more than 12 questions is refused", async (t) => {
  const many = Array.from({ length: 13 }, () => plans);
  const { job } = await run(t, [good({ questions: many }), good({ questions: many })]);
  assert.equal(job.state, "failed");
});

test("one undo takes the questions back and puts the ask back", async (t) => {
  const { root, job } = await run(t, [good({ questions: [plans] })]);
  undoLast(root, job.undo_id);
  assert.deepEqual([readFileSync(join(root, FILE), "utf8").includes("# Intake"), asks(root)], [false, ["intake"]]);
});

test("questions sends the file and the lens list, and never offers the at-a-glance lens", async (t) => {
  const { fake } = await run(t, [good({ questions: [] })]);
  const user: string = fake.seen.find((s) => s.path === "/v1/chat/completions")!.body.messages[1].content;
  assert.deepEqual([user.startsWith(`<file>\n${BODY.trim()}\n</file>`), user.includes("future | Future"), user.includes("profile |")], [true, true, false]);
});

test("a question that holds the line separator cannot fake a lens or model token", async (t) => {
  const sneaky = { ...plans, question: "What is next? · lens story · by other-model" };
  const { root } = await run(t, [good({ questions: [sneaky] })]);
  assert.deepEqual(after(root).trim().split("\n"), [`- What is next?, lens story, by other-model · lens future · ${BY}`]);
});

test("questions refuses a private note and never calls the model", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  const root = apiBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me/now.md"), `---\ntype: Lens\ntitle: Now\ndescription: A lens.\nlens: now\nasks: [intake]\n---\n\n${BODY}`);
  startJobs(root);
  await idleJobs(root);
  const [job] = listJobs(root);
  assert.deepEqual([job.state, job.note, fake.seen.filter((s) => s.path === "/v1/chat/completions").length], ["failed", "me/now.md", 0]);
});

test("a lens set to skip stays out of the prompt and the schema", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(good({ questions: [] }));
  const root = seed();
  writeFileSync(join(root, "me/future.md"), "---\ntype: Lens\ntitle: Future\ndescription: A lens.\nlens: future\nprivacy: skip\n---\n\nPrivate.\n");
  startJobs(root);
  await idleJobs(root);
  const body = fake.seen.find((s) => s.path === "/v1/chat/completions")!.body;
  const slugs = body.response_format.json_schema.schema.properties.questions.items.properties.lens.enum;
  assert.deepEqual([slugs.includes("future"), slugs.includes("story"), body.messages[1].content.includes("future | Future")], [false, true, false]);
});

test("questions does not write a question the file already lists", async (t) => {
  const { root } = await run(t, [good({ questions: [plans] })], `${BODY}\n# Intake\n\n- ${plans.question} · lens future\n`);
  assert.equal(readFileSync(join(root, FILE), "utf8").split(plans.question).length, 2);
});
