import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = join(import.meta.dirname, "..", "write-config.sh");

function write(lines: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "write-config-"));
  const envFile = join(dir, "web.env");
  const out = join(dir, "wrangler.toml");
  writeFileSync(envFile, lines.join("\n") + "\n");
  execFileSync("bash", [SCRIPT], {
    env: { PATH: process.env.PATH!, BRAIN_WEB_ENV: envFile, BRAIN_WRANGLER_OUT: out },
  });
  return readFileSync(out, "utf8");
}

const ROUTE = 'routes = [{ pattern = "app.example.com", custom_domain = true }]';

test("with no APP_HOST there is no custom domain route and workers_dev is on", () => {
  const toml = write(["D1_ID=d1", "MAC_HOST=home.example.com"]);
  assert.match(toml, /^workers_dev = true$/m);
  assert.doesNotMatch(toml, /routes =/);
  assert.doesNotMatch(toml, /vpc_services/);
  assert.doesNotMatch(toml, /__[A-Z_]+__|^#@/m);
});

test("an empty APP_HOST is the same as no APP_HOST", () => {
  assert.doesNotMatch(write(["D1_ID=d1", "MAC_HOST=h.example.com", "APP_HOST="]), /routes =/);
});

test("with APP_HOST and MAC_HOST the routes, D1 binding and vars are as before", () => {
  const toml = write(["D1_ID=d1", "MAC_HOST=home.example.com", "APP_HOST=app.example.com"]);
  assert.ok(toml.includes(ROUTE));
  assert.match(toml, /database_id = "d1"/);
  assert.match(toml, /migrations_dir = "migrations"/);
  assert.match(toml, /^MAC_ORIGIN = "https:\/\/home\.example\.com"$/m);
  assert.match(toml, /^# PAIRING = "1"$/m);
  assert.doesNotMatch(toml, /vpc_services/);
});

test("with VPC_SERVICE_ID the HOME binding is written and MAC_ORIGIN is left out", () => {
  const toml = write(["D1_ID=d1", "VPC_SERVICE_ID=svc-1"]);
  assert.match(toml, /\[\[vpc_services\]\]\nbinding = "HOME"\nservice_id = "svc-1"/);
  assert.doesNotMatch(toml, /^MAC_ORIGIN/m);
  assert.doesNotMatch(toml, /routes =/);
});

test("VPC_SERVICE_ID with APP_HOST and MAC_HOST keeps all three", () => {
  const toml = write([
    "D1_ID=d1",
    "VPC_SERVICE_ID=svc-1",
    "APP_HOST=app.example.com",
    "MAC_HOST=home.example.com",
  ]);
  assert.ok(toml.includes(ROUTE));
  assert.match(toml, /service_id = "svc-1"/);
  assert.match(toml, /^MAC_ORIGIN = /m);
});

test("with neither MAC_HOST nor VPC_SERVICE_ID the script stops", () => {
  assert.throws(() => write(["D1_ID=d1"]));
});
