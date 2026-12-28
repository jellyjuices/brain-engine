import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Api, apiFor, TOKEN } from "./api-helpers.ts";
import { REPO } from "./fixture.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

const SKIPPED = { state: "open", skipped: ["agent", "devices"] };
const NEVER_OPENED = { state: "done", skipped: [] };

function setUpBrain(before: (brain: string) => void = () => {}): string {
  const root = mkdtempSync(join(tmpdir(), "brain-setup-route-"));
  const brain = join(root, "brain");
  mkdirSync(brain);
  before(brain);
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: join(root, "home"), BRAIN_CONFIG: join(root, "config"), NODE: process.execPath, npm_config_prefix: join(root, "npm") };
  delete env.BRAIN_HOME;
  const run = spawnSync("bash", [join(REPO, "..", "ops", "setup.sh"), "--brain", brain, "--no-jobs", "--no-install"], { env, input: "", encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return brain;
}

async function ask(api: Api, method: string, body?: unknown, headers: Record<string, string> = { Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` }) {
  const res = await fetch(`${api.base}/api/setup`, { method, headers: { Origin: api.base, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  return [res.status, await res.json()];
}

test("setup.sh opens the first setup of a new brain only, and a saved choice is read back", async (t) => {
  const api = await apiFor(t, setUpBrain());
  assert.deepEqual(await ask(api, "GET"), [200, { state: "open", skipped: [] }]);
  assert.deepEqual(await ask(api, "PUT", SKIPPED), [200, SKIPPED]);
  assert.deepEqual(await ask(api, "PUT", SKIPPED), [200, SKIPPED]);
  assert.deepEqual(await ask(api, "GET"), [200, SKIPPED]);

  const old = await apiFor(t,setUpBrain((brain) => writeFileSync(join(brain, "AGENTS.md"), "My rules.\n")));
  assert.deepEqual(await ask(old, "GET"), [200, NEVER_OPENED]);
});

test("a bad state or part is 400, another caller is 403, and nothing is saved", async (t) => {
  const api = await apiFor(t);
  const bad = [{ state: "shut", skipped: [] }, { state: "done", skipped: ["voice"] }, { state: "done" }];
  const refused = await Promise.all(bad.map((body) => ask(api, "PUT", body)));
  const agent = { Authorization: `Bearer ${issueAgentToken(api.agentFile)}` };
  const worker = { Authorization: `Bearer ${TOKEN}` };
  const others = await Promise.all([ask(api, "GET", undefined, agent), ask(api, "PUT", SKIPPED, agent), ask(api, "PUT", SKIPPED, worker)]);
  assert.deepEqual([...refused, ...others].map(([status]) => status), [400, 400, 400, 403, 403, 403]);
  assert.deepEqual(await ask(api, "GET"), [200, NEVER_OPENED]);
});
