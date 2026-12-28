import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { currentVersion, engineLayout, installedVersions, pointCurrent, versionsToDelete } from "../src/core/engine-layout.ts";

function engine(...versions: string[]): string {
  const root = join(realpathSync(mkdtempSync(join(tmpdir(), "brain-layout-"))), "my engine");
  mkdirSync(root);
  versions.forEach((version) => mkdirSync(join(root, "releases", version), { recursive: true }));
  return root;
}

test("a folder with .git is a checkout", () => {
  const root = engine();
  mkdirSync(join(root, ".git"));
  assert.deepEqual(engineLayout(root), { kind: "checkout", root });
});

test("a git worktree, where .git is a file, is a checkout", () => {
  const root = engine();
  writeFileSync(join(root, ".git"), "gitdir: elsewhere\n");
  assert.deepEqual(engineLayout(root), { kind: "checkout", root });
});

test("a version folder and the current link both give the release root", () => {
  const root = engine("0.2.0");
  pointCurrent(root, "0.2.0");
  assert.deepEqual(engineLayout(join(root, "releases", "0.2.0")), { kind: "release", root });
  assert.deepEqual(engineLayout(join(root, "current")), { kind: "release", root });
});

test("a checkout that holds a releases folder stays a checkout", () => {
  const root = engine("0.2.0");
  mkdirSync(join(root, ".git"));
  assert.deepEqual(engineLayout(join(root, "releases", "0.2.0")), { kind: "checkout", root });
});

test("a copy with no .git and no version folder is plain", () => {
  const root = engine();
  const named = join(root, "releases", "brain-engine");
  mkdirSync(named, { recursive: true });
  assert.deepEqual(engineLayout(root), { kind: "plain", root });
  assert.deepEqual(engineLayout(named), { kind: "plain", root: named });
});

test("current moves from one version to another and leaves no spare link", () => {
  const root = engine("0.1.0", "0.2.0");
  pointCurrent(root, "0.1.0");
  assert.equal(currentVersion(root), "0.1.0");
  pointCurrent(root, "0.2.0");
  assert.equal(currentVersion(root), "0.2.0");
  assert.equal(readlinkSync(join(root, "current")), join("releases", "0.2.0"));
  assert.deepEqual(readdirSync(root).sort(), ["current", "releases"]);
});

test("current refuses a version that is not installed and keeps the old one", () => {
  const root = engine("0.1.0");
  pointCurrent(root, "0.1.0");
  assert.throws(() => pointCurrent(root, "0.9.0"), /0\.9\.0 is not installed/);
  assert.throws(() => pointCurrent(root, "../releases/0.1.0"), /is not installed/);
  assert.equal(currentVersion(root), "0.1.0");
});

test("a real folder named current is left alone, with no spare link", () => {
  const root = engine("0.1.0");
  mkdirSync(join(root, "current"));
  writeFileSync(join(root, "current", "keep.txt"), "mine");
  assert.throws(() => pointCurrent(root, "0.1.0"));
  assert.deepEqual(readdirSync(join(root, "current")), ["keep.txt"]);
  assert.deepEqual(readdirSync(root).sort(), ["current", "releases"]);
});

test("a missing or dangling current has no version, and can be pointed again", () => {
  const root = engine("0.1.0", "0.2.0");
  assert.equal(currentVersion(root), undefined);
  symlinkSync(join("releases", "0.0.1"), join(root, "current"));
  assert.equal(currentVersion(root), undefined);
  pointCurrent(root, "0.2.0");
  assert.equal(currentVersion(root), "0.2.0");
});

test("versions list newest first by number, and skip other names", () => {
  const root = engine("0.9.0", "0.141.0", "0.20.0", "download");
  writeFileSync(join(root, "releases", "1.0.0"), "a file");
  assert.deepEqual(installedVersions(root), ["0.141.0", "0.20.0", "0.9.0"]);
  assert.deepEqual(installedVersions(engine()), []);
});

test("two versions are kept, the one in use always among them", () => {
  const root = engine("0.1.0", "0.2.0", "0.3.0", "0.4.0");
  assert.deepEqual(versionsToDelete(root), ["0.2.0", "0.1.0"]);
  pointCurrent(root, "0.4.0");
  assert.deepEqual(versionsToDelete(root), ["0.2.0", "0.1.0"]);
  pointCurrent(root, "0.1.0");
  assert.deepEqual(versionsToDelete(root), ["0.3.0", "0.2.0"]);
  rmSync(join(root, "releases", "0.2.0"), { recursive: true });
  rmSync(join(root, "releases", "0.3.0"), { recursive: true });
  assert.deepEqual(versionsToDelete(root), []);
});
