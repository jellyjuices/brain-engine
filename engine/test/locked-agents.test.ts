import { beforeEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor, now, type Api } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { helperOn } from "./helper-fake.ts";
import { log } from "../src/core/log.ts";
import { queueJob, saveJob } from "../src/helper/store.ts";
import { TOOLS } from "../src/interface/mcp/tools.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";

const PRIVACY = join(TEST_CONFIG, "privacy.json");
const SHED = "projects/garden-shed.md";
const LOCKED = "resources/n1.md";
const LINK = `[Syrup plan](../${LOCKED})`;
const SECRET = /syrup|maple|buckets|sugarshed|\bn[1-8]\b/i;

const LOCKED_NOTES: Record<string, string> = {
  [LOCKED]: `---\ntype: Note\ntitle: Syrup plan\ndescription: A sugarshed file.\ntags: [sugarshed]\n---\n\nTap the maple in March.\n\n# To-dos\n\n- [ ] Buy forty buckets · due ${now}\n\n# Related\n\n- [Garden shed](../${SHED})\n`,
  "goals/n2.md": "---\ntype: Goal\ntitle: Sell syrup\nstatus: active\nareas: [health]\n---\n\n# Why\n\nMaple.\n\n# Targets\n\n- [ ] Fill forty buckets\n",
  "decisions/n3.md": `---\ntype: Decision\ntitle: Which syrup?\nstatus: open\ndecide_by: ${now}\nareas: [health]\n---\n\n# Options\n\nMaple.\n`,
  "journal/n4.md": "---\ntype: Journal\ntitle: Syrup day\ndescription: A day.\ndate: 2026-11-04T09:00\nsorted: false\n---\n\nI tapped the maple.\n",
  "inbox/n5.md": "---\ntype: Capture\ncreated: 2026-11-04T09:00\nclient_id: old-add\n---\n\nAsk about maple buckets\n",
  "events/n6.md": `---\ntype: Event\ntitle: Syrup fair\ndate: ${now}\n---\n\nMaple fair.\n`,
  "resources/n7.md": "---\ntype: Note\ntitle: Syrup list\ndescription: For the maple.\n---\n\nForty buckets of cedar.\n",
  "topics/n8.md": "---\ntype: Topic\ntitle: Syrup words\ndescription: A topic.\naliases: [Maple]\ntags: [sugarshed]\n---\n\nForty buckets of cedar.\n",
  "me/now.md":"---\ntype: Lens\ntitle: Now\nprivacy: full\n---\n\n# Open threads\n\n- [ ] Why the syrup?\n\n# Intake log\n\n## 2026-11-01\n\n- The maple fills my week\n",
};

const SHED_TEXT = `---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\nThe wood list is in ${LINK} and ${LOCKED}.\n\n# To-dos\n\n- [ ] Stack the logs · due ${now} · re ${LINK}\n- [ ] Buy cedar boards · due ${now}\n\n# Related\n\n- ${LINK} · source\n\n# Notes\n\n- 2026-11-01 · Cedar is in, as ${LINK} says\n`;

beforeEach(() => {
  helperOn("http://127.0.0.1:9");
  rmSync(PRIVACY, { force: true });
});

function lockedBrain(): string {
  const root = apiBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  for (const [path, text] of Object.entries({ ...LOCKED_NOTES, [SHED]: SHED_TEXT })) writeFileSync(join(root, path), text);
  log(root, `tagged ${LOCKED}: +wood`);
  log(root, 'thread "Why the syrup?" starred');
  queueJob(root, LOCKED, "split");
  saveJob(root, { ...queueJob(root, SHED, "enrich"), state: "failed", reason: `Not filed into ${LOCKED}` });
  return root;
}

interface Doors {
  api: Api;
  tool: (name: string, args: object) => Promise<{ isError: boolean; text: string }>;
}

async function doors(t: TestContext): Promise<Doors> {
  const api = await apiFor(t, lockedBrain(), { agentRate: 10_000 });
  await api.call("PUT", "/api/privacy", { words: ["maple"] });
  const agent = issueAgentToken(api.agentFile);
  const tool: Doors["tool"] = async (name, args) => {
    const { data } = await api.call("POST", "/mcp", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, agent);
    return { isError: data.result.isError, text: data.result.content[0].text };
  };
  return { api, tool };
}

const READS: [string, object][] = [
  ["find", { q: "cedar" }],
  ["find", { q: "wood list" }],
  ["find", { q: "tap in March forty", type: "Note" }],
  ["ask", { q: "Where is the wood list for the garden shed?" }],
  ["changes", { path: SHED }],
  ["todos", { view: "all" }],
  ["today", {}],
  ["read_note", { path: SHED }],
  ["find_references", { path: SHED }],
  ["unsorted", {}],
  ["relations", { path: SHED }],
  ["intake_next", {}],
  ["intake_status", {}],
  ["goals", {}],
  ["tags", {}],
  ["sorted", {}],
  ["log", { n: 200 }],
  ["jobs", {}],
  ["fix_file_names", {}],
  ["tag", { path: SHED, add: ["woodwork"] }],
  ["add", { client_id: "old-add", text: "Ask again" }],
  ["add", { client_id: "a1", text: "today: call the roofer" }],
  ["done", { ref: "cedar boards" }],
  ["undo", {}],
  ["make_note", { type: "Thing", title: "Ladder" }],
  ["add_relation", { from: SHED, to: "people/alex-sample.md" }],
  ["intake_track", { track: "work" }],
];

const ON_LOCKED: [string, object][] = [
  ["read_note", { path: LOCKED }],
  ["read_note", { path: "resources/N1.md" }],
  ["changes", { path: LOCKED }],
  ["relations", { path: LOCKED }],
  ["goal", { path: "goals/n2.md" }],
  ["decision", { path: "decisions/n3.md" }],
  ["edit_note", { path: LOCKED, body: "Mine now.", base: "x" }],
  ["edit_note", { path: SHED, related: LOCKED, base: "x" }],
  ["make_note", { type: "Thing", title: "Tap", relations: [{ to: LOCKED }] }],
  ["tag", { path: LOCKED, add: ["wood"] }],
  ["add_relation", { from: LOCKED, to: SHED }],
  ["add_relation", { from: SHED, to: LOCKED }],
  ["add", { client_id: "a2", text: "Mine now", kind: "fact", into: LOCKED }],
  ["sort", { path: "inbox/n5.md", into: SHED, when: "today" }],
  ["sort", { path: "journal/n4.md", into: SHED, when: "today" }],
  ["move_line", { path: LOCKED, line: `- [ ] Buy forty buckets · due ${now}`, into: SHED }],
  ["intake_save", { lens: "now", question: "What fills it?", line: "Work." }],
  ["intake_skip", { question: "Why the syrup?" }],
  ["done", { ref: "forty" }],
  ["move", { ref: "forty", when: "tomorrow" }],
  ["skip", { ref: "forty" }],
  ["edit_todo", { ref: `${LOCKED}::Buy forty buckets`, text: "Mine" }],
  ["edit_todo", { ref: `${LOCKED}::Buy forty buckets`, text: "Mine", when: "today" }],
  ["skip", { ref: `${LOCKED}::Buy forty buckets` }],
  ["delete_todo", { ref: `${LOCKED}::Buy forty buckets` }],
  ["delete_todo", { ref: "events/n6.md" }],
];

test("the calls below cover every tool", () => {
  assert.deepEqual([...new Set([...READS, ...ON_LOCKED].map(([name]) => name))].sort(), TOOLS.map((tool) => tool.def.name).sort());
});

test("no tool gives an agent the title, a line or the path of a locked note, also through a link from an open note", async (t) => {
  const { tool } = await doors(t);
  const answers: [string, string][] = [];
  for (const [name, args] of READS) answers.push([name, (await tool(name, args)).text]);
  assert.deepEqual(answers.filter(([, text]) => SECRET.test(text) || text.includes("Something went wrong")), []);
  assert.match(answers.find(([name]) => name === "read_note")![1], /wood list is in \[Locked note\]\(locked:/);
});

test("a call on a locked note fails as if it is not there, and changes no file", async (t) => {
  const { api, tool } = await doors(t);
  const files = () => [...Object.keys(LOCKED_NOTES), SHED].map((path) => readFileSync(join(api.root, path), "utf8"));
  const before = files();
  const failed: [string, boolean][] = [];
  for (const [name, args] of ON_LOCKED) failed.push([name, (await tool(name, args)).isError]);
  assert.deepEqual([failed.filter(([, isError]) => !isError), files()], [[], before]);
  const write = await tool("edit_note", { path: LOCKED, body: "Mine now.", base: "x" });
  assert.deepEqual(JSON.parse(write.text), { error: `No note at ${LOCKED}.`, status: 404 });
});

test("a call on a locked note gets the same answer as a call on a missing note", async (t) => {
  const locked = await doors(t);
  const missing = await doors(t);
  for (const path of Object.keys(LOCKED_NOTES)) rmSync(join(missing.api.root, path));
  const calls = ON_LOCKED.filter(([name]) => name !== "intake_save");
  const answersOf = async ({ tool }: Doors) => {
    const answers: [string, string][] = [];
    for (const [name, args] of calls) answers.push([name, (await tool(name, args)).text]);
    return answers;
  };
  assert.deepEqual(await answersOf(locked), await answersOf(missing));
});

test("an agent edits an open note, and its link to a locked note stays whole", async (t) => {
  const { api, tool } = await doors(t);
  const note = JSON.parse((await tool("read_note", { path: SHED })).text);
  const edited = await tool("edit_note", { path: SHED, body: note.body.replace("The wood list", "My wood list"), base: note.hash });
  const done = await tool("done", { ref: "Stack the logs" });
  const text = readFileSync(join(api.root, SHED), "utf8");
  assert.deepEqual([edited.isError, done.isError, text.includes("- [x] Stack the logs"), text.includes("locked:"), text.split(LINK).length], [false, false, true, false, 5]);
  assert.ok(text.includes(`My wood list is in ${LINK} and ${LOCKED}.`), text);
});

test("the owner still reads, finds and lists a locked note", async (t) => {
  const { api } = await doors(t);
  const read = await api.call("GET", `/api/notes/${LOCKED}`);
  const found = await api.call("GET", "/api/find?q=syrup%20plan");
  const todos = await api.call("GET", "/api/todos?view=all");
  const shed = await api.call("GET", `/api/notes/${SHED}`);
  assert.deepEqual([read.data.title, found.data.hits[0].path, shed.data.body.includes(LINK)], ["Syrup plan", LOCKED, true]);
  assert.ok(todos.data.items.some((item: { text: string }) => item.text === "Buy forty buckets"));
});
