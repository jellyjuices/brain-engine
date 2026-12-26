import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const PLUGINS = join(REPO, "..", "ops", "scripts", "setup-plugins.sh");

const cases = [
  { name: "a set plugin is on", text: "set      plugin hex", expected: 0 },
  { name: "a plugin that is not set is off", text: "not set  plugin hex", expected: 1 },
  { name: "a plugin with a longer name does not count", text: "set      plugin hexagon", expected: 1 },
];

for (const c of cases) {
  test(c.name, () => {
    const script = `. "${PLUGINS}"; printf '%s\n' "${c.text}" | plugin_on hex`;
    const run = spawnSync("bash", ["-c", script], { encoding: "utf8" });
    assert.equal(run.status, c.expected, `stdout: ${run.stdout}\nstderr: ${run.stderr}`);
  });
}
