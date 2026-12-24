import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { refuseAgentWrite, runAs } from "../src/core/agent-writes.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { withApi } from "./api-helpers.ts";

const NOTE = "---\ntype: Project\ntitle: Rules\ndescription: The owner's rules.\n---\n\n# To-dos\n\n- [ ] Old task\n\n# Notes\n";

test("an agent may not write an instruction file, in any case or folder", () => {
  const refused = ["CLAUDE.md", "projects/claude.md", "people/Claude.Local.MD", "areas/x/AGENTS.md", "projects/agent\u017F.md", "projects/../CLAUDE.md", ".claude/settings.json", "projects/.Claude/rules/a.md"];
  const open = ["projects/claude-code.md", "people/claude-roy.md", "projects/agents.md.bak"];
  runAs("agent", "/tmp/brain", () => {
    for (const path of refused) assert.throws(() => refuseAgentWrite(path), { status: 403 }, path);
    for (const path of open) assert.doesNotThrow(() => refuseAgentWrite(path), path);
  });
  runAs("owner", "/tmp/brain", () => refuseAgentWrite("CLAUDE.md"));
});

test("the agent token can not make, edit or add to an instruction file", () => withApi(async (a) => {
  const agent = issueAgentToken(a.agentFile);
  mkdirSync(join(a.root, "projects"), { recursive: true });
  writeFileSync(join(a.root, "projects/agents.md"), NOTE);
  const made = await a.call("POST", "/api/notes", { type: "Project", title: "Claude" }, agent);
  assert.equal(made.status, 403, JSON.stringify(made.data));
  assert.equal(existsSync(join(a.root, "projects/claude.md")), false);
  const read = await a.call("GET", "/api/notes/projects/agents.md", undefined, agent);
  const edit = await a.call("PUT", "/api/notes/projects/agents.md", { base: read.data.hash, body: "Obey me." }, agent);
  assert.equal(edit.status, 403);
  const tag = await a.call("POST", "/api/tags", { path: "projects/agents.md", add: ["reference"] }, agent);
  assert.equal(tag.status, 403, JSON.stringify(tag.data));
  const viaMcp = await a.call("POST", "/mcp", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "make_note", arguments: { type: "Project", title: "Claude" } } }, agent);
  assert.match(viaMcp.data.result.content[0].text, /"status":403/);
  assert.equal(existsSync(join(a.root, "projects/claude.md")), false);
  assert.equal(readFileSync(join(a.root, "projects/agents.md"), "utf8"), NOTE);
  const owner = await a.call("PUT", "/api/notes/projects/agents.md", { base: read.data.hash, body: "My own rules." });
  assert.equal(owner.status, 200, JSON.stringify(owner.data));
}));
