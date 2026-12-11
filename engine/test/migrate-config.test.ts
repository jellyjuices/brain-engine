import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrateConfig } from "../migrations/2026-12-11-config.ts";
import { configDir, configValue } from "../src/core/home.ts";
import { makeBrain } from "./fixture.ts";

const read = (path: string) => readFileSync(path, "utf8");

function oldSetup(): { root: string; old: string } {
  const root = makeBrain();
  const old = mkdtempSync(join(tmpdir(), "brain-old-config-"));
  writeFileSync(join(old, "env"), `NODE=/bin/node\nBRAIN_HOME=${root}\nBRAIN_ENGINE=/engine\nBRAIN_HELPER_TOKEN=secret\n`);
  writeFileSync(join(old, "token"), "owner-token\n", { mode: 0o600 });
  writeFileSync(join(old, "web.env"), "APP_HOST=a\n", { mode: 0o600 });
  writeFileSync(join(root, ".gitignore"), ".reports/\n");
  mkdirSync(join(root, ".claude"), { recursive: true });
  writeFileSync(join(root, ".claude/settings.json"), JSON.stringify({ permissions: { deny: ["Bash(rm)"] } }));
  execFileSync("git", ["-C", root, "init", "-q"]);
  return { root, old };
}

function setEnv(env: Record<string, string | undefined>): void {
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function withEnv<T>(env: Record<string, string | undefined>, run: () => T): T {
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  setEnv(env);
  try {
    return run();
  } finally {
    setEnv(saved);
  }
}

test("the dry run lists the moves and changes nothing", () => {
  const { root, old } = oldSetup();
  const r = migrateConfig(root, { oldDir: old });
  assert.equal(r.wrote, false);
  assert.ok(r.changes.some((c) => c.startsWith("token: move")));
  assert.ok(existsSync(join(old, "token")));
  assert.equal(existsSync(join(root, ".config")), false);
});

test("--write moves the keys into .config/, keeps the paths behind, and git ignores them", () => {
  const { root, old } = oldSetup();
  const r = migrateConfig(root, { oldDir: old, write: true });
  assert.equal(r.wrote, true);
  assert.equal(read(join(root, ".config/token")), "owner-token\n");
  assert.equal(statSync(join(root, ".config")).mode & 0o777, 0o700);
  assert.equal(statSync(join(root, ".config/token")).mode & 0o777, 0o600);
  assert.equal(existsSync(join(old, "token")), false);
  assert.equal(read(join(root, ".config/env")), "BRAIN_HELPER_TOKEN=secret\n");
  assert.equal(read(join(old, "env")), `NODE=/bin/node\nBRAIN_HOME=${root}\nBRAIN_ENGINE=/engine\n`);
  assert.match(read(join(root, ".gitignore")), /^\.reports\/\n\.config\/\n$/);
  execFileSync("git", ["-C", root, "check-ignore", "-q", ".config/token"]);
  const deny = JSON.parse(read(join(root, ".claude/settings.json"))).permissions.deny;
  assert.deepEqual(deny, ["Bash(rm)", "Read(./.config/**)", "Edit(./.config/**)", "Write(./.config/**)"]);
});

test("a second run changes nothing, and a different copy stays for the owner", () => {
  const { root, old } = oldSetup();
  migrateConfig(root, { oldDir: old, write: true });
  writeFileSync(join(old, "web.env"), "APP_HOST=b\n");
  const r = migrateConfig(root, { oldDir: old, write: true });
  assert.deepEqual(r.changes, []);
  assert.equal(r.byHand.length, 1);
  assert.equal(read(join(root, ".config/web.env")), "APP_HOST=a\n");
});

test("it moves nothing when git would still hold .config/", () => {
  const { root, old } = oldSetup();
  writeFileSync(join(root, ".gitignore"), ".reports/\n!.config/\n");
  mkdirSync(join(root, ".config"));
  writeFileSync(join(root, ".config/note"), "x");
  execFileSync("git", ["-C", root, "add", "-f", ".config/note"]);
  assert.throws(() => migrateConfig(root, { oldDir: old, write: true }), /Nothing moved/);
  assert.ok(existsSync(join(old, "token")));
});

test("configDir reads the brain's .config/ after the move, and the old folder before it", () => {
  const { root, old } = oldSetup();
  const home = mkdtempSync(join(tmpdir(), "brain-home-"));
  mkdirSync(join(home, ".config"));
  const pointer = join(home, ".config", "brain");
  execFileSync("cp", ["-R", old, pointer]);
  withEnv({ HOME: home, BRAIN_CONFIG: undefined, BRAIN_HOME: undefined }, () => {
    assert.equal(configDir(), pointer);
    assert.equal(configValue("BRAIN_HELPER_TOKEN"), "secret");
    migrateConfig(root, { oldDir: pointer, write: true });
    assert.equal(configDir(), join(root, ".config"));
    assert.equal(configValue("BRAIN_HELPER_TOKEN"), "secret");
    assert.equal(configValue("BRAIN_ENGINE"), "/engine");
  });
});
