import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { askCover, askText } from "../src/helper/ask-text.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { capText, MAX_RESULT } from "../src/interface/mcp/tools.ts";
import { TextBody } from "../src/interface/server-send.ts";
import type { DigestLine } from "../shared/ask/digest.ts";
import { apiBrain, apiFor, type Api } from "./api-helpers.ts";

const ROBIN = "people/robin-sample.md";
const JAMIE = "people/jamie-example.md";
const QUESTION = "What medication does Robin take?";
const dated = (count: number) => Array.from({ length: count }, (_, i) => `- 2026-02-${String((i % 27) + 1).padStart(2, "0")} · We talked about the made-up pottery class, time ${i + 1}.`).join("\n");

const NOTES: Record<string, string> = {
  [ROBIN]: `---\ntype: Person\ntitle: Robin\ndescription: A friend from the pottery class.\n---\n\n# Likes\n\n- Ramen and lemon cake.\n\n# Notes\n\n${dated(80)}\n`,
  [JAMIE]: "---\ntype: Person\ntitle: Jamie Example\n---\n\n# Notes\n\n- 2026-03-02 · Jamie takes ibuprofen for a sore knee.\n",
};

async function askApi(t: { after: (fn: () => void) => void }): Promise<{ api: Api; agent: string }> {
  const root = apiBrain();
  for (const [path, body] of Object.entries(NOTES)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  const api = await apiFor(t, root);
  return { api, agent: issueAgentToken(api.agentFile) };
}

async function agentText(api: Api, agent: string, path: string): Promise<{ type: string; text: string }> {
  const res = await fetch(api.base + path, { headers: { Authorization: `Bearer ${agent}` } });
  return { type: res.headers.get("content-type") ?? "", text: await res.text() };
}

const line = (path: string, n: number, title: string, text: string, heading?: string): DigestLine => ({ path, line: n, date: null, origin: "Person", title, type: "Person", ...(heading && { heading }), text });

test("an agent's ask says which words no line holds, and sets apart a line about someone else", async (t) => {
  const { api, agent } = await askApi(t);
  const { type, text } = await agentText(api, agent, `/api/ask?q=${encodeURIComponent(QUESTION)}`);
  const [head, aside = "", other = ""] = text.split(/\n\n/);
  assert.match(type, /^text\/plain/);
  assert.match(head, /No line holds these words of the question: "medication"\./);
  assert.match(head, /The brain likely does not hold the answer\./);
  assert.match(head, /Never guess/);
  assert.doesNotMatch(text, /Lines that hold words of the question \(place/);
  assert.match(aside, /from notes it does not name/);
  assert.match(aside, new RegExp(`${JAMIE}:\\d+ \\| Jamie Example \\(Person\\) \\| 2026-03-02 \\| \\[Notes\\] Jamie takes ibuprofen`));
  assert.match(other, /may not be about it/);
  assert.match(other, new RegExp(`${ROBIN}:\\d+ \\| Robin \\(Person\\) \\| \\[Likes\\] Ramen and lemon cake\\.`));
});

test("an agent's ask fits the result cap and ends on a whole line", async (t) => {
  const { api, agent } = await askApi(t);
  const { text } = await agentText(api, agent, `/api/ask?q=${encodeURIComponent("What about the pottery class with Robin?")}`);
  assert.ok(Buffer.byteLength(text) <= MAX_RESULT, `got ${Buffer.byteLength(text)} bytes`);
  assert.match(text, /\(\d+ more lines not shown\. Ask with more exact words, or call read_note with a path\.\)\n/);
  assert.equal(capText(new TextBody(text, "text/plain")), text);
});

test("an agent's ask with no line says the brain holds none", async (t) => {
  const { api, agent } = await askApi(t);
  const { text } = await agentText(api, agent, "/api/ask?q=zebra%20crossing%3F");
  assert.equal(text, "Question: zebra crossing?\nThe brain holds no line on this question. Say so. Never guess an answer. To look another way, call find with one or two exact words.\n");
});

test("the owner's ask keeps its JSON shape", async (t) => {
  const { api } = await askApi(t);
  const { data } = await api.call("GET", `/api/ask?q=${encodeURIComponent(QUESTION)}`);
  assert.deepEqual(Object.keys(data), ["question", "lines", "answer", "meaning", "hits", "model"]);
  assert.deepEqual(data.lines.filter((l: DigestLine) => l.path === ROBIN && l.heading === "Likes").map((l: DigestLine) => l.text), ["Ramen and lemon cake."]);
});

test("a question that is only a name keeps every line as a match", () => {
  const lines = [line(ROBIN, 9, "Robin", "Ramen and lemon cake.", "Likes")];
  const cover = askCover("Who is Robin?", lines);
  assert.deepEqual([cover.named, cover.missing, cover.holding, cover.aside, cover.other], [["robin"], [], lines, [], []]);
  assert.doesNotMatch(askText("Who is Robin?", lines), /No line/);
});

test("a heading counts as words of the line, and a line that names the subject is not set apart", () => {
  const likes = line(ROBIN, 9, "Robin", "Ramen and lemon cake.", "Likes");
  const journal = line("journal/2026-10-30.md", 8, "2026-10-30", "Robin likes the new kiln.");
  const cover = askCover("What does Robin like?", [likes, journal]);
  assert.deepEqual([cover.holding, cover.aside, cover.missing], [[likes, journal], [], []]);
});

test("a long text result is cut at a whole line", () => {
  const text = Array.from({ length: 200 }, (_, i) => `A made-up line, number ${i}, about nothing real.`).join("\n");
  const cut = capText(new TextBody(text, "text/plain"));
  assert.ok(Buffer.byteLength(cut) <= MAX_RESULT);
  assert.match(cut, /about nothing real\.\n\[Cut at 4 KB\./);
});

test("an agent's find says why each note matched and carries no answer field", async (t) => {
  const { api, agent } = await askApi(t);
  const found = (await api.call("GET", "/api/find?q=ibuprofen", undefined, agent)).data;
  const named = (await api.call("GET", "/api/find?q=Robin", undefined, agent)).data;
  const none = (await api.call("GET", "/api/find?q=zebra", undefined, agent)).data;
  assert.deepEqual(Object.keys(found), ["note", "top_line", "meaning", "hits"]);
  assert.deepEqual(found.hits.map((h: { path: string; by: string }) => [h.path, h.by]), [[JAMIE, "words"]]);
  assert.match(found.note, /not an answer/);
  assert.deepEqual([named.hits[0].path, named.hits[0].by, Object.keys(named).at(-1)], [ROBIN, "name", "card"]);
  assert.deepEqual([none.hits, none.top_line], [[], null]);
  assert.match(none.note, /^No note matches\./);
});

test("the owner's find keeps its shape", async (t) => {
  const { api } = await askApi(t);
  const { data } = await api.call("GET", "/api/find?q=ibuprofen");
  assert.deepEqual([Object.keys(data), "by" in data.hits[0]], [["answer", "meaning", "hits"], false]);
});
