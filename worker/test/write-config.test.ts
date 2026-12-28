import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The script writes next to itself, so it runs from a copy in a temp folder.
function writeConfig(t: TestContext, webEnv: string[]): string {
  const root = mkdtempSync(join(tmpdir(), "write-config-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "worker"));
  mkdirSync(join(root, "ops", "scripts"), { recursive: true });
  mkdirSync(join(root, "config"));
  function copy(path: string) {
    copyFileSync(new URL(`../../${path}`, import.meta.url), join(root, path));
  }
  copy("worker/write-config.sh");
  copy("worker/wrangler.example.toml");
  copy("ops/scripts/config-dir.sh");
  writeFileSync(join(root, "config", "web.env"), `${webEnv.join("\n")}\n`);
  execFileSync("bash", [join(root, "worker", "write-config.sh")], {
    env: { PATH: process.env.PATH, HOME: root, BRAIN_CONFIG: join(root, "config") },
  });
  return readFileSync(join(root, "worker", "wrangler.toml"), "utf8");
}

test("with no APP_HOST the app runs on workers.dev with no route", (t) => {
  const toml = writeConfig(t, ["D1_ID=db-1", "VPC_SERVICE_ID=vpc-1"]);
  assert.match(toml, /^workers_dev = true$/m);
  assert.doesNotMatch(toml, /^routes|custom_domain|MAC_ORIGIN|__[A-Z0-9_]+__/m);
});

test("with APP_HOST the app runs on the custom domain and on workers.dev", (t) => {
  const toml = writeConfig(t, [
    "APP_HOST=app.example.com",
    "MAC_HOST=home.example.com",
    "D1_ID=db-1",
  ]);
  assert.match(toml, /^routes = \[\{ pattern = "app\.example\.com", custom_domain = true \}\]$/m);
  assert.match(toml, /^workers_dev = true$/m);
  assert.doesNotMatch(toml, /__[A-Z0-9_]+__/);
});

test("with VPC_SERVICE_ID the HOME binding is written and MAC_ORIGIN stays", (t) => {
  const toml = writeConfig(t, [
    "APP_HOST=app.example.com",
    "MAC_HOST=home.example.com",
    "D1_ID=db-1",
    "VPC_SERVICE_ID=vpc-1",
  ]);
  assert.match(toml, /^\[\[vpc_services\]\]\nbinding = "HOME"\nservice_id = "vpc-1"$/m);
  assert.match(toml, /^MAC_ORIGIN = "https:\/\/home\.example\.com"$/m);
});

test("with no VPC_SERVICE_ID there is no binding and MAC_ORIGIN is used", (t) => {
  const toml = writeConfig(t, ["MAC_HOST=home.example.com", "D1_ID=db-1"]);
  assert.doesNotMatch(toml, /vpc_services|"HOME"|VPC/);
  assert.match(toml, /^MAC_ORIGIN = "https:\/\/home\.example\.com"$/m);
});
