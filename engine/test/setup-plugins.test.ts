import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const PLUGINS = join(REPO, "..", "ops", "scripts", "setup-plugins.sh");

const cases = [
  { name: "set plugin hex matches hex", text: "set      plugin hex", plugin: "hex", expected: 0 },
  { name: "not set plugin hex does not match hex", text: "not set  plugin hex", plugin: "hex", expected: 1 },
  { name: "set plugin hexagon does not match hex", text: "set      plugin hexagon", plugin: "hex", expected: 1 },
  { name: "set plugin calendar does not match hex", text: "set      plugin calendar", plugin: "hex", expected: 1 },
  { name: "broken plugin hex does not match hex", text: "broken   plugin hex", plugin: "hex", expected: 1 },
];

for (const c of cases) {
  test(c.name, () => {
    const script = `. "${PLUGINS}"; printf '%s\n' "${c.text}" | plugin_on ${c.plugin}`;
    const run = spawnSync("bash", ["-c", script], { encoding: "utf8" });
    assert.equal(run.status, c.expected, `stdout: ${run.stdout}\nstderr: ${run.stderr}`);
  });
}
