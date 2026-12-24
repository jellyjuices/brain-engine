import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fakeHelper, good, helperOn } from "./helper-fake.ts";
import { apiBrain, apiFor, type Api } from "./api-helpers.ts";

const ROBIN = "people/robin-sample.md";
const BIRTHDAY_LINE = 5;

const NOTES: Record<string, string> = {
  [ROBIN]: [
    "---",
    "type: Person",
    "title: Robin",
    "full_name: Robin Sample",
    "birthday: 1997-11-03",
    "description: A friend from the pottery class.",
    "generated: {by: claude, at: 2026-10-20T15:03:12}",
    "---",
    "",
    "# Likes",
    "",
    "- Ramen and lemon cake.",
    "",
    "# Avoid",
    "",
    "- Cheap things.",
    "",
  ].join("\n"),
  "people/jamie-example.md": "---\ntype: Person\ntitle: Jamie Example\nbirthday: --06-02\n---\n\n# Notes\n",
  "journal/2026-10-30.md": "---\ntype: Journal\ndate: 2026-10-30\n---\n\n# Evening\n\nThe kiln cracked and the glaze test was lost.\n",
  "me/values.md": "---\ntype: Lens\ntitle: Values\n---\n\n# Notes\n\nThe kiln makes me feel calm.\n",
  ".archive/old-kiln.md": "---\ntype: Thing\ntitle: Old kiln\n---\n\n# Notes\n\nThe kiln was sold.\n",
};

async function askApi(t: { after: (fn: () => void) => void }): Promise<Api> {
  const root = apiBrain();
  for (const [path, body] of Object.entries(NOTES)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return apiFor(t, root);
}

interface Line {
  path: string;
  line: number;
  date: string | null;
  title: string;
  text: string;
}

async function linesFor(api: Api, question: string): Promise<Line[]> {
  return (await api.call("GET", `/api/ask?q=${encodeURIComponent(question)}`)).data.lines;
}

test("a birthday question finds the birthday field of the person, however the name is written", async (t) => {
  const api = await askApi(t);
  const questions = ["When is robins birthday", "When is Robin's birthday?", "when was Robin Sample born?"];
  const found = await Promise.all(questions.map(async (question) => {
    const line = (await linesFor(api, question)).find((l) => l.path === ROBIN && l.line === BIRTHDAY_LINE);
    return [line?.title, line?.text, line?.date];
  }));
  assert.deepEqual(found, questions.map(() => ["Robin", "Birthday: November 3, 1997", null]));
});

test("a question about a person finds a plain fact with no date", async (t) => {
  const lines = await linesFor(await askApi(t), "What does Robin like?");
  assert.ok(lines.some((l) => l.path === ROBIN && l.text === "Ramen and lemon cake."));
});

test("a birthday question that names nobody finds every birthday, also one with no year", async (t) => {
  const lines = await linesFor(await askApi(t), "Whose birthday is in June?");
  const birthdays = lines.filter((l) => l.text.startsWith("Birthday: ")).map((l) => `${l.title} ${l.text}`);
  assert.deepEqual(birthdays.sort(), ["Jamie Example Birthday: June 2", "Robin Birthday: November 3, 1997"]);
});

test("a journal hit gives the words under the heading, not the heading", async (t) => {
  const lines = await linesFor(await askApi(t), "What happened with the kiln glaze?");
  const entry = lines.find((l) => l.path === "journal/2026-10-30.md");
  assert.deepEqual([entry?.text, entry?.date], ["The kiln cracked and the glaze test was lost.", "2026-10-30"]);
});

test("private and archived notes give no lines", async (t) => {
  const lines = await linesFor(await askApi(t), "What about the kiln?");
  assert.deepEqual(lines.filter((l) => l.path.startsWith("me/") || l.path.startsWith(".archive/")), []);
});

async function promptFor(t: { after: (fn: () => void) => void }, question: string, lines: { path: string; line: number }[]): Promise<{ prompts: string[]; state: any }> {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  const api = await askApi(t);
  fake.replies.push(good({ answer: "Yes.", cites: [] }));
  const { id } = (await api.call("POST", "/api/ask/answer", { question, lines })).data;
  let state: any = { state: "working" };
  for (let i = 0; i < 100 && state.state === "working"; i++) {
    await wait(20);
    state = (await api.call("GET", `/api/ask/answer?id=${id}`)).data;
  }
  return { prompts: fake.seen.filter((s) => s.path === "/v1/chat/completions").map((s) => s.body.messages[1].content), state };
}

test("the helper reads the birthday in plain words, with the name of the person", async (t) => {
  const { prompts } = await promptFor(t, "When is robins birthday", [{ path: ROBIN, line: BIRTHDAY_LINE }]);
  assert.match(prompts[0], /robin-sample\.md:5 \| Birthday: November 3, 1997 \| from "Robin"/);
});

test("the helper sees the heading of a line, so a dislike never reads as a like", async (t) => {
  const { prompts } = await promptFor(t, "What does Robin like?", [{ path: ROBIN, line: 16 }]);
  assert.match(prompts[0], /robin-sample\.md:16 \| - Cheap things\. \| from "Robin", under "Avoid"/);
});

test("a private line that a device sends never reaches the helper", async (t) => {
  const { prompts, state } = await promptFor(t, "What about the kiln?", [{ path: "me/values.md", line: 8 }]);
  assert.deepEqual([prompts, state], [[], { state: "done", answer: "", cites: [] }]);
});
