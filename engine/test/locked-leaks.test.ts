import { beforeEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor, type Api } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { fakeEmbedder } from "./t9-brain.ts";
import { embedPending } from "../src/core/embed.ts";
import { updateIndex, useEmbedder } from "../src/core/search.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";

const SHED = "projects/garden-shed.md";
const ALEX = "people/alex-sample.md";
const LOCKED = "resources/syrup-plan.md";
const LINK = `[Syrup plan](../${LOCKED})`;
const LOCKED_TEXT = "---\ntype: Note\ntitle: Syrup plan\ndescription: A file.\n---\n\nTap the maple in March.\n";
const SHED_TEXT = `---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\nThe wood list is in ${LINK}.\n\n# To-dos\n\n- [ ] Stack the logs\n`;

beforeEach(() => rmSync(join(TEST_CONFIG, "privacy.json"), { force: true }));

interface Answer {
  isError: boolean;
  text: string;
}

interface Doors {
  api: Api;
  tool: (name: string, args: object) => Promise<Answer>;
}

async function doors(t: TestContext, files: Record<string, string> = {}): Promise<Doors> {
  const root = apiBrain();
  for (const [path, text] of Object.entries({ [LOCKED]: LOCKED_TEXT, [SHED]: SHED_TEXT, ...files })) writeFileSync(join(root, path), text);
  const api = await apiFor(t, root, { agentRate: 10_000 });
  await api.call("PUT", "/api/privacy", { words: ["maple"] });
  const agent = issueAgentToken(api.agentFile);
  const tool: Doors["tool"] = async (name, args) => {
    const { data } = await api.call("POST", "/mcp", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, agent);
    return { isError: data.result.isError, text: data.result.content[0].text };
  };
  return { api, tool };
}

const hitPaths = (answer: Answer): string[] => JSON.parse(answer.text).hits.map((hit: { path: string }) => hit.path);
const messages = (answer: Answer): string[] => JSON.parse(answer.text).entries.map((entry: { msg: string }) => entry.msg);

test("a note with broken frontmatter that holds a private word is not there for an agent", async (t) => {
  const { tool } = await doors(t, { "people/bo.md": "---\ntype: Person\ntitle: Bo\ndescription: maple: [broken\n---\n\nA friend.\n" });
  const read = await tool("read_note", { path: "people/bo.md" });
  assert.deepEqual([hitPaths(await tool("find", { q: "broken" })), JSON.parse(read.text)], [[], { error: "No note at people/bo.md.", status: 404 }]);
});

test("the log names no locked note after the owner deletes it, and still names it to the owner", async (t) => {
  const { api, tool } = await doors(t);
  await api.call("POST", "/api/tags", { path: LOCKED, add: ["wood"] });
  await api.call("DELETE", `/api/notes/${LOCKED}`);
  await tool("tag", { path: SHED, add: ["wood"] });
  const owner = (await api.call("GET", "/api/log")).data.entries.map((entry: { msg: string }) => entry.msg);
  assert.deepEqual(messages(await tool("log", {})), [`tagged ${SHED}: +wood`]);
  assert.deepEqual(owner, [`tagged ${SHED}: +wood`, `deleted ${LOCKED} → .archive/syrup-plan.md`, `tagged ${LOCKED}: +wood`]);
});

test("the log names no locked note when its file goes with no log line", async (t) => {
  const { api, tool } = await doors(t);
  await api.call("POST", "/api/tags", { path: LOCKED, add: ["wood"] });
  rmSync(join(api.root, LOCKED));
  assert.deepEqual(messages(await tool("log", {})), []);
});

test("an agent undo with no id stops at a change it may not see, and the owner can undo that change", async (t) => {
  const { api, tool } = await doors(t);
  await tool("tag", { path: SHED, add: ["wood"] });
  await tool("add", { client_id: "a1", text: "Likes maple", kind: "fact", into: ALEX });
  const undone = await tool("undo", {});
  assert.deepEqual([undone.isError, JSON.parse(undone.text).error], [true, "Nothing to undo."]);
  assert.match(readFileSync(join(api.root, SHED), "utf8"), /^#wood$/m);
  const owner = await api.call("POST", "/api/undo", {});
  assert.deepEqual([owner.status, readFileSync(join(api.root, ALEX), "utf8").includes("maple")], [200, false]);
});

test("an undo that no longer fits quotes the cut lines to an agent and the whole lines to the owner", async (t) => {
  const { api, tool } = await doors(t);
  const seen = JSON.parse((await tool("read_note", { path: SHED })).text);
  const { undo_id: id } = JSON.parse((await tool("edit_note", { path: SHED, body: seen.body.replace("wood", "oak"), base: seen.hash })).text);
  writeFileSync(join(api.root, SHED), SHED_TEXT.replace("wood", "elm"));
  const agent = JSON.parse((await tool("undo", { id })).text).error;
  const owner = (await api.call("POST", "/api/undo", { id })).data.error;
  assert.match(agent, /now: The oak list is in \[Locked note\]\(locked:[0-9a-f]{16}\)\.\n +was: The wood list is in \[Locked note\]\(locked:[0-9a-f]{16}\)\.$/);
  assert.equal(owner, `${SHED} changed since. Undo it by hand:\n  now: The oak list is in ${LINK}.\n  was: The wood list is in ${LINK}.`);
});

test("a to-do edit that an agent sends again answers with the cut words", async (t) => {
  const { tool } = await doors(t, { [SHED]: SHED_TEXT.replace("Stack the logs", `Stack the logs by ${LINK}`) });
  const { items } = JSON.parse((await tool("todos", { view: "all" })).text);
  const { ref, text } = items.find((item: { path: string }) => item.path === SHED);
  const send = async () => JSON.parse((await tool("edit_todo", { ref, text: text.replace("logs", "boards"), client_id: "e1" })).text);
  const first = await send();
  const again = await send();
  assert.match(first.text, /^Stack the boards by \[Locked note\]\(locked:[0-9a-f]{16}\)$/);
  assert.deepEqual([again.text, again.line, again.ref], [first.text, first.line, first.ref]);
  assert.equal((await tool("undo", {})).isError, false);
});

const GONE: [string, (api: Api) => Promise<unknown>][] = [
  ["the owner deletes it", (api) => api.call("DELETE", `/api/notes/${LOCKED}`)],
  ["its file goes with no log line", async (api) => rmSync(join(api.root, LOCKED))],
];

for (const [name, go] of GONE) {
  test(`a link to a locked note stays cut for an agent when ${name}, and an agent save keeps it whole`, async (t) => {
    const { api, tool } = await doors(t);
    await api.call("POST", "/api/tags", { path: LOCKED, add: ["wood"] });
    await go(api);
    const seen = JSON.parse((await tool("read_note", { path: SHED })).text);
    assert.match(seen.body, /^The wood list is in \[Locked note\]\(locked:[0-9a-f]{16}\)\.$/m);
    assert.deepEqual(hitPaths(await tool("find", { q: "syrup plan" })), []);
    const saved = await tool("edit_note", { path: SHED, body: seen.body.replace("wood", "oak"), base: seen.hash });
    assert.deepEqual([saved.isError, readFileSync(join(api.root, SHED), "utf8").includes(`The oak list is in ${LINK}.`)], [false, true]);
    assert.equal((await api.call("GET", `/api/notes/${SHED}`)).data.body.includes(LINK), true);
  });
}

test("a link to a path that has an open note again is whole for an agent", async (t) => {
  const { api, tool } = await doors(t);
  await api.call("DELETE", `/api/notes/${LOCKED}`);
  writeFileSync(join(api.root, LOCKED), LOCKED_TEXT.replace("maple", "birch"));
  assert.ok(JSON.parse((await tool("read_note", { path: SHED })).text).body.includes(LINK));
});

const ARCHIVED = ".archive/syrup-plan.md";
const ON_ARCHIVED: [string, object][] = [
  ["read_note", { path: ARCHIVED }],
  ["read_note", { path: ".archive/Syrup-Plan.md" }],
  ["changes", { path: ARCHIVED }],
  ["relations", { path: ARCHIVED }],
  ["find_references", { path: ARCHIVED }],
  ["goal", { path: ARCHIVED }],
  ["decision", { path: ARCHIVED }],
  ["edit_note", { path: ARCHIVED, body: "Mine now.", base: "x" }],
  ["tag", { path: ARCHIVED, add: ["wood"] }],
  ["add_relation", { from: SHED, to: ARCHIVED }],
  ["add", { client_id: "a2", text: "Mine now", kind: "fact", into: ARCHIVED }],
  ["make_note", { type: "Thing", title: "Tap", relations: [{ to: ARCHIVED }] }],
  ["edit_todo", { ref: `${ARCHIVED}::Tap the maple in March.`, text: "Mine" }],
  ["find", { q: "tap in March" }],
];

test("each call on a locked note in the archive gets the same answer as on a missing note", async (t) => {
  const locked = await doors(t);
  const missing = await doors(t);
  await locked.api.call("DELETE", `/api/notes/${LOCKED}`);
  rmSync(join(missing.api.root, LOCKED));
  const answersOf = async ({ tool }: Doors) => {
    const answers: [string, string][] = [];
    for (const [name, args] of ON_ARCHIVED) answers.push([name, (await tool(name, args)).text]);
    return answers;
  };
  const answers = await answersOf(locked);
  assert.deepEqual(answers, await answersOf(missing));
  assert.deepEqual(answers.filter(([, text]) => /maple|March/.test(text)), []);
  assert.equal((await locked.api.call("GET", `/api/notes/${ARCHIVED}`)).data.title, "Syrup plan");
});

test("find gives an agent no open note for the words of a link to a locked note", async (t) => {
  const { api, tool } = await doors(t);
  const owner = (await api.call("GET", "/api/find?q=syrup%20plan")).data.hits.map((hit: { path: string }) => hit.path);
  assert.deepEqual([hitPaths(await tool("find", { q: "syrup plan" })), hitPaths(await tool("find", { q: "wood list" }))], [[], [SHED]]);
  assert.deepEqual(owner, [LOCKED, SHED]);
});

test("the meaning search gives an agent no open note for the label of a link to a locked note", async (t) => {
  t.after(() => useEmbedder(undefined));
  useEmbedder(fakeEmbedder);
  const { api, tool } = await doors(t, {
    [SHED]: SHED_TEXT.replace("Syrup plan", "Dentist"),
    [ALEX]: "---\ntype: Person\ntitle: Alex Sample\ndescription: Has a puppy.\n---\n",
  });
  updateIndex(api.root);
  await embedPending(api.root, fakeEmbedder);
  const owner = (await api.call("GET", "/api/find?q=molar")).data.hits.map((hit: { path: string }) => hit.path);
  assert.deepEqual([owner, hitPaths(await tool("find", { q: "molar" })), hitPaths(await tool("find", { q: "vet" }))], [[SHED], [], [ALEX]]);
});

test("a new note of an agent does not count past the name of a locked note, and the locked note stays", async (t) => {
  const { api, tool } = await doors(t);
  const made = JSON.parse((await tool("make_note", { type: "Note", title: "Syrup plan" })).text);
  assert.deepEqual([made.path, made.created], ["resources/syrup-plan-2026-11-05.md", true]);
  assert.equal(readFileSync(join(api.root, LOCKED), "utf8"), LOCKED_TEXT);
});

test("an agent gets the hash of the text it sees, and a save with an old hash is 409", async (t) => {
  const { api, tool } = await doors(t);
  const seen = JSON.parse((await tool("read_note", { path: SHED })).text);
  const owner = (await api.call("GET", `/api/notes/${SHED}`)).data;
  assert.notEqual(seen.hash, owner.hash);
  writeFileSync(join(api.root, SHED), SHED_TEXT.replace("[Syrup plan]", "[Syrup list]"));
  const late = await tool("edit_note", { path: SHED, body: "Mine now.", base: seen.hash });
  const again = JSON.parse(late.text).current ?? JSON.parse((await tool("read_note", { path: SHED })).text);
  const saved = await tool("edit_note", { path: SHED, body: again.body.replace("wood", "oak"), base: again.hash });
  assert.deepEqual([JSON.parse(late.text).status, saved.isError], [409, false]);
  assert.match(readFileSync(join(api.root, SHED), "utf8"), /The oak list is in \[Syrup list\]\(\.\.\/resources\/syrup-plan\.md\)\./);
});
