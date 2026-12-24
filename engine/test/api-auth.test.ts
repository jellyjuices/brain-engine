import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RateLimit, issueAgentToken } from "../src/interface/server-agent.ts";
import { ROUTES } from "../src/interface/routes/table.ts";
import { withApi } from "./api-helpers.ts";
import { refuseAgentWrite, runAs } from "../src/core/agent-writes.ts";

test("health answers with no token", () => withApi(async (a) => {
  assert.equal((await a.call("GET", "/api/health", undefined, null)).status, 200);
}));

test("every route but health is 401 with no token", () => withApi(async (a) => {
  const calls = ROUTES.map(async (r) => {
    const path = r.prefix ? `${r.path}garden-shed.md` : r.path;
    const body = r.method === "GET" || r.method === "DELETE" ? undefined : {};
    return `${r.method} ${path} ${(await a.call(r.method, path, body, null)).status}`;
  });
  const seen = await Promise.all(calls);
  assert.deepEqual(seen.filter((s) => !s.endsWith(" 401")), []);
}));

test("a made-up token is 401", () => withApi(async (a) => {
  assert.equal((await a.call("GET", "/api/unsorted", undefined, "made-up")).status, 401);
}));

test("agent token: the owner makes it, a helper uses it, the owner revokes it", () => withApi(async (a) => {
  const made = await a.call("POST", "/api/agent-token", {});
  assert.equal(made.status, 200);
  const agent = made.data.token as string;
  assert.equal(made.data.path, a.agentFile);
  assert.equal(statSync(a.agentFile).mode & 0o777, 0o600);
  assert.equal((await a.call("GET", "/api/unsorted", undefined, agent)).status, 200);
  assert.equal((await a.call("POST", "/api/agent-token", {}, agent)).status, 403);
  assert.equal((await a.call("DELETE", "/api/agent-token", undefined, agent)).status, 403);
  const add = await a.call("POST", "/api/add", { client_id: "g1", text: "a helper's thought", by: "owner" }, agent);
  assert.match(readFileSync(join(a.root, add.data.path), "utf8"), /generated: \{by: agent,/);
  assert.equal((await a.call("DELETE", "/api/agent-token")).data.revoked, true);
  assert.equal((await a.call("GET", "/api/unsorted", undefined, agent)).status, 401);
}));

test("agent token: every hidden route is 403, and the owner still gets in", () => withApi(async (a) => {
  const agent = (await a.call("POST", "/api/agent-token", {})).data.token as string;
  const hidden = ROUTES.filter((r) => r.mcp === false);
  const seen = await Promise.all(hidden.map(async (r) => {
    const path = r.prefix ? `${r.path}garden-shed.md` : r.path;
    const body = r.method === "GET" || r.method === "DELETE" ? undefined : {};
    return `${r.method} ${path} ${(await a.call(r.method, path, body, agent)).status}`;
  }));
  assert.ok(hidden.length > 20);
  assert.deepEqual(seen.filter((s) => !s.endsWith(" 403")), []);
  assert.equal((await a.call("GET", "/api/notes")).status, 200);
}));

test("agent token: calls past the rate limit get 429 with Retry-After; the owner has no limit", () => withApi(async (a) => {
  const agent = (await a.call("POST", "/api/agent-token", {})).data.token as string;
  assert.equal((await a.call("GET", "/api/log", undefined, agent)).status, 200);
  assert.equal((await a.call("GET", "/api/log", undefined, agent)).status, 200);
  const third = await a.call("GET", "/api/log", undefined, agent);
  assert.equal(third.status, 429);
  const retryAfter = Number(third.headers.get("retry-after"));
  assert.ok(retryAfter > 0, `got ${retryAfter}`);
  assert.equal((await a.call("GET", "/api/log")).status, 200);
}, { agentRate: 2 }));

test("rate limit opens again after the minute", () => {
  const limit = new RateLimit(1);
  assert.equal(limit.take(1_000), 0);
  const wait = limit.take(2_000);
  assert.ok(wait > 0, `got ${wait}`);
  assert.equal(limit.take(61_001), 0);
});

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
