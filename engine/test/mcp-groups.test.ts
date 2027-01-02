import { test } from "node:test";
import assert from "node:assert/strict";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { FIRST, GROUPS } from "../src/interface/mcp/groups.ts";
import { TOOLS } from "../src/interface/mcp/tools.ts";
import { type Api, withApi } from "./api-helpers.ts";

const FIRST_LIST_BYTES = 6 * 1024;
const names = (tools: { name: string }[]) => tools.map((tool) => tool.name);

async function rpc(a: Api, door: string, method: string, params?: Record<string, unknown>) {
  const res = await fetch(a.base + door, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${issueAgentToken(a.agentFile)}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, ...(params && { params }) }),
  });
  return (await res.json()).result;
}

const call = async (a: Api, name: string, args: Record<string, unknown>) => {
  const result = await rpc(a, "/mcp", "tools/call", { name, arguments: args });
  return { isError: result.isError as boolean, text: result.content[0].text as string };
};

test("every tool is in one group, and the first tools exist", () => {
  const grouped = Object.values(GROUPS).flatMap((group) => group.tools);
  const known = TOOLS.map((tool) => tool.def.name);
  assert.deepEqual([...grouped].sort(), [...known].sort());
  assert.deepEqual(FIRST.filter((name) => !known.includes(name)), []);
});

test("the tool list starts with the first tools and the two that open the rest, in under 6 KB", () => withApi(async (a) => {
  const { tools } = await rpc(a, "/mcp", "tools/list");
  const size = Buffer.byteLength(JSON.stringify(tools));
  assert.deepEqual(names(tools).sort(), [...FIRST, "more_tools", "use_tool"].sort());
  assert.ok(size < FIRST_LIST_BYTES, `got ${size} bytes`);
}));

test("the address picks the groups to start with", () => withApi(async (a) => {
  const { tools } = await rpc(a, "/mcp?tools=intake,goals", "tools/list");
  assert.deepEqual(names(tools).sort(), [...GROUPS.intake.tools, ...GROUPS.goals.tools, "more_tools", "use_tool"].sort());
}));

test("the address can ask for every tool, with none to open the rest", () => withApi(async (a) => {
  const { tools } = await rpc(a, "/mcp?tools=all", "tools/list");
  assert.deepEqual(names(tools), TOOLS.map((tool) => tool.def.name));
}));

test("a group the server does not know gives the first tools", () => withApi(async (a) => {
  const { tools } = await rpc(a, "/mcp?tools=made-up", "tools/list");
  assert.deepEqual(names(tools).sort(), [...FIRST, "more_tools", "use_tool"].sort());
}));

test("more_tools with no group names each group and its tools", () => withApi(async (a) => {
  const { isError, text } = await call(a, "more_tools", {});
  const lines = text.split("\n").slice(1);
  assert.equal(isError, false);
  assert.deepEqual(lines.map((line) => line.split(":")[0]), Object.keys(GROUPS));
  assert.match(text, /^intake: Run the intake questions\. Tools: intake_next, intake_status, intake_save, intake_skip, intake_track\.$/m);
}));

test("more_tools with a group gives each tool whole, past the 4 KB cap", () => withApi(async (a) => {
  const { text } = await call(a, "more_tools", { group: "todos" });
  const shown = JSON.parse(text.slice(text.indexOf("\n") + 1)) as { name: string; inputSchema: { required?: string[] } }[];
  assert.deepEqual(names(shown), [...GROUPS.todos.tools]);
  assert.deepEqual(shown.find((tool) => tool.name === "move")?.inputSchema.required, ["ref", "when"]);
}));

test("more_tools with a made-up group names the real ones", () => withApi(async (a) => {
  const { isError, text } = await call(a, "more_tools", { group: "made-up" });
  assert.equal(isError, true);
  assert.match(text, /must be one of: search, todos, notes, sort, goals, intake, server/);
}));

test("use_tool runs a tool that is not in the first list", () => withApi(async (a) => {
  const { isError, text } = await call(a, "use_tool", { name: "relations", arguments: { path: "people/alex-sample.md" } });
  assert.equal(isError, false);
  assert.deepEqual(Object.keys(JSON.parse(text)).sort(), Object.keys((await a.call("GET", "/api/relations?path=people/alex-sample.md")).data).sort());
}));

test("use_tool with a made-up name points at more_tools", () => withApi(async (a) => {
  const { isError, text } = await call(a, "use_tool", { name: "made_up_tool" });
  assert.equal(isError, true);
  assert.match(text, /Unknown tool: made_up_tool\. Call more_tools to see the tools\./);
}));
