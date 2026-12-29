import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TEST_CONFIG, makeBrain } from "./fixture.ts";
import { checkNode, checkUpdateJob, doctorCommand, runDoctor, type Part, type Runner } from "../src/core/doctor.ts";

const SWIFTBAR_DIR = mkdtempSync(join(tmpdir(), "brain-swiftbar-"));
writeFileSync(join(SWIFTBAR_DIR, "brain.5m.sh"), "");

function fakeRunner(over: { healthy?: boolean; failing?: string[] } = {}): Runner {
  return {
    run(cmd) {
      if (over.failing?.includes(cmd)) return { ok: false, out: "" };
      return { ok: true, out: cmd === "defaults" ? `${SWIFTBAR_DIR}\n` : `${cmd} 1.0\n` };
    },
    health: async () => over.healthy ?? true,
  };
}

function goodSetup(): void {
  const brain = makeBrain();
  writeFileSync(
    join(TEST_CONFIG, "env"),
    `NODE=/usr/bin/node\nBRAIN_HOME=${brain}\nBRAIN_ENGINE=/engine\nBRAIN_HELPER_URL=http://127.0.0.1:11434\nBRAIN_HELPER_MODEL=qwen\n`,
  );
  writeFileSync(
    join(TEST_CONFIG, "relay.env"),
    "RELAY_URL=https://relay.example\nRELAY_TOKEN=abc\n",
  );
  writeFileSync(
    join(TEST_CONFIG, "web.env"),
    "APP_HOST=app.example\nMAC_HOST=home.example\nD1_ID=d1\n",
  );
  writeFileSync(join(TEST_CONFIG, "cloudflared.yml"), "tunnel: x\n");
}

beforeEach(() => {
  rmSync(TEST_CONFIG, { recursive: true, force: true });
  mkdirSync(TEST_CONFIG, { recursive: true });
  for (const key of ["BRAIN_HOME", "BRAIN_WHISPER_BIN", "BRAIN_WHISPER_MODEL"])
    delete process.env[key];
  process.env.BRAIN_RELAY_ENV = join(TEST_CONFIG, "relay.env");
  process.env.BRAIN_WEB_ENV = join(TEST_CONFIG, "web.env");
  goodSetup();
});

const byName = (parts: Part[]) => Object.fromEntries(parts.map((part) => [part.name, part]));

async function doctor(runner: Runner): Promise<{ code: number; text: string }> {
  let text = "";
  const code = await doctorCommand(runner, (chunk) => {
    text += chunk;
  });
  return { code, text };
}

test("a good setup shows every part set and exits 0", async () => {
  const parts = await runDoctor(fakeRunner());
  const notReady = parts.filter((part) => part.state !== "set").map((part) => part.name);
  assert.deepEqual(notReady, ["voice", "plugin calendar", "plugin figma", "plugin google", "plugin hex", "plugin slack"]);
  assert.equal((await doctor(fakeRunner())).code, 0);
});

test("a missing env file fails the required parts and names the fix", async () => {
  rmSync(join(TEST_CONFIG, "env"));
  const parts = byName(await runDoctor(fakeRunner()));
  assert.equal(parts.env.state, "not set");
  assert.equal(parts["brain folder"].state, "not set");
  const { code, text } = await doctor(fakeRunner());
  assert.equal(code, 1);
  assert.match(text, /not set\s+env[\s\S]*Fix: Run ops\/setup.sh/);
});

test("an env file with a missing key is broken", async () => {
  writeFileSync(join(TEST_CONFIG, "env"), "NODE=/usr/bin/node\n");
  assert.equal(byName(await runDoctor(fakeRunner())).env.state, "broken");
});

test("a down server is broken and exits 1", async () => {
  const { code, text } = await doctor(fakeRunner({ healthy: false }));
  assert.equal(code, 1);
  assert.match(text, /broken\s+brain serve[\s\S]*Fix: Start it: brain serve/);
});

test("missing optional parts are not set but never fail the exit code", async () => {
  rmSync(join(TEST_CONFIG, "web.env"));
  rmSync(join(TEST_CONFIG, "relay.env"));
  const runner = fakeRunner({ failing: ["launchctl", "defaults", "cloudflared"] });
  const parts = await runDoctor(runner);
  const notSet = parts.filter((part) => part.state === "not set").map((part) => part.name);
  assert.deepEqual(notSet, [
    "job com.brain.daily",
    "job com.brain.serve",
    "job com.brain.pull",
    "job com.brain.tunnel",
    "job com.brain.update",
    "SwiftBar",
    "relay",
    "tunnel",
    "web.env",
    "voice",
    "plugin calendar",
    "plugin figma",
    "plugin google",
    "plugin hex",
    "plugin slack",
  ]);
  const { code, text } = await doctor(runner);
  assert.equal(code, 0);
  assert.match(text, /not set\s+web\.env.*\(optional\)/);
  assert.doesNotMatch(text, /\bMac\b/);
});

test("a release with no update job says how to load it", () => {
  const part = checkUpdateJob("release", { ok: false, out: "" });
  assert.deepEqual([part.name, part.state, part.required], ["job com.brain.update", "not set", false]);
  assert.match(part.fix ?? "", /ops\/setup\.sh.*com\.brain\.update/);
});

test("a git checkout with no update job has nothing to fix", () => {
  const part = checkUpdateJob("git", { ok: false, out: "" });
  assert.deepEqual([part.state, part.fix, part.detail], ["not set", undefined, "not needed: this engine is a git checkout"]);
});

test("web.env with an empty key is broken", async () => {
  writeFileSync(join(TEST_CONFIG, "web.env"), "APP_HOST=app.example\nMAC_HOST=\nD1_ID=d1\n");
  const part = byName(await runDoctor(fakeRunner()))["web.env"];
  assert.equal(part.state, "broken");
  assert.match(part.fix ?? "", /MAC_HOST/);
});

test("an old Node is broken", () => {
  assert.equal(checkNode("22.17.0").state, "broken");
  assert.equal(checkNode("v24.1.0").state, "set");
});

test("plugin hex is set when it is on with a good brain_url", async () => {
  writeFileSync(join(TEST_CONFIG, "plugins.json"), JSON.stringify({ hex: { on: true, setup: { brain_url: "http://127.0.0.1:8787/" } } }));
  const hex = byName(await runDoctor(fakeRunner()))["plugin hex"];
  assert.deepEqual([hex.state, hex.required], ["set", false]);
});
