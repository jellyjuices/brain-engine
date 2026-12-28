import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const PLUGINS = join(REPO, "..", "ops", "scripts", "setup-plugins.sh");

const cases = [
  { name: "a set plugin is on", text: "set      plugin hex", expected: 0 },
  { name: "a plugin that is not set is off", text: "not set  plugin hex", expected: 1 },
  {
    name: "a plugin with a longer name does not count",
    text: "set      plugin hexagon",
    expected: 1,
  },
];

const SETUP = join(REPO, "..", "ops", "setup.sh");

const states = [
  {
    name: "off",
    doctor: "not set  plugin hex (optional)",
    says: /^ask: Turn on the Hex plugin\?.*\n$/,
  },
  {
    name: "on",
    doctor: "set      plugin hex (optional)",
    says: /^ok: The Hex plugin is on\nsay: Paste this into Hex.*\n {2}BRAIN_URL=.*hex-to-brain\.sh\n$/,
  },
  {
    name: "on with a changed line",
    doctor: "broken   plugin hex (optional)\n         Fix: Script line changed. Copy it again.",
    says: /^say: The Hex line changed\. Copy the new line.*\n$/,
  },
];

for (const s of states) {
  test(`setup says that Hex is ${s.name}`, () => {
    const askHex = readFileSync(SETUP, "utf8")
      .match(/^ask_hex\(\) \{\n[\s\S]*?\n\}\n/m)![0]
      .replace("[ -t 0 ] || return 0", "");
    const script = `set -euo pipefail; . "${PLUGINS}"; ok() { echo "ok: $1"; }; say() { echo "say: $1"; }; config_value() { echo http://127.0.0.1:8787; }
read() { echo "ask: $3"; return 1; }; doctor_text() { printf '%s\n' "$DOCTOR"; }; DRY=0 ENGINE=/engine
${askHex}
ask_hex`;
    const run = spawnSync("bash", ["-c", script], {
      env: { ...process.env, DOCTOR: s.doctor },
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, s.says);
  });
}

for (const c of cases) {
  test(c.name, () => {
    const script = `. "${PLUGINS}"; printf '%s\n' "${c.text}" | plugin_on hex`;
    const run = spawnSync("bash", ["-c", script], { encoding: "utf8" });
    assert.equal(run.status, c.expected, `stdout: ${run.stdout}\nstderr: ${run.stderr}`);
  });
}
