import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";
import { bad, fakeOutside, FORK, linkOf, makeArchive, makeEngines, NEW, OLD, sumsOf } from "./update-fake.ts";
import { downloadRelease } from "../src/update/download.ts";
import { installRelease, pruneReleases, switchTo } from "../src/update/install.ts";

const releases = (base: string) => readdirSync(join(base, "releases")).sort();

test("the download follows GitHub to its file store and matches the sum", async () => {
  const archive = makeArchive();
  assert.deepEqual(await downloadRelease(FORK, NEW, fakeOutside(archive)), archive);
});

test("a wrong sum, or none for this file, stops the download", async () => {
  const archive = makeArchive();
  for (const sums of [sumsOf(Buffer.from("other")), sumsOf(archive, "other.tar.gz"), ""])
    await assert.rejects(downloadRelease(FORK, NEW, fakeOutside(archive, sums)), /does not match the release/);
});

test("the download never leaves https or GitHub", async () => {
  for (const location of ["http://github.com/x", "https://example.com/x", "https://githubusercontent.com.example.com/x"]) {
    const fake = fakeOutside();
    fake.web[`https://github.com/${FORK}/releases/download/v${NEW}/SHA256SUMS`] = () => new Response(null, { status: 302, headers: { location } });
    fake.web[location] = () => new Response("a trap");
    await assert.rejects(downloadRelease(FORK, NEW, fake), /download did not work/);
  }
});

test("a release installs beside the old one, and the switch is one new link", () => {
  const base = makeEngines(OLD);
  const fake = fakeOutside();
  mkdirSync(join(base, "releases", NEW));
  writeFileSync(join(base, "releases", NEW, "half.txt"), "from a run that died");
  const dir = installRelease(base, NEW, makeArchive(), fake);
  assert.equal(existsSync(join(dir, "half.txt")), false);
  assert.match(fake.calls.join(), /^npm ci /);
  assert.equal(linkOf(base), OLD);
  switchTo(base, NEW);
  assert.equal(readlinkSync(join(base, "current")), `releases/${NEW}`);
  assert.deepEqual(readdirSync(base).sort(), ["current", "releases"]);
});

const UNSAFE: [string, RegExp, Buffer][] = [
  ["a path above its folder", /not allowed: \.\.\/escape\.txt/, makeArchive((dir) => {
    writeFileSync(join(dir, "..", "escape.txt"), "x");
    return [".", "../escape.txt"];
  })],
  ["a full path", /not allowed: \/.*full\.txt/, makeArchive((dir) => {
    writeFileSync(join(dir, "full.txt"), "x");
    return [".", join(dir, "full.txt")];
  })],
  ["a link", /not allowed: l.*link/, makeArchive((dir) => {
    symlinkSync("/etc", join(dir, "link"));
    return ["."];
  })],
  ["another version inside", /release\.json says version 0\.3\.0/, makeArchive(undefined, "0.3.0")],
  ["no archive", /tar .* failed/, Buffer.from("not a tar")],
];

for (const [name, detail, archive] of UNSAFE)
  test(`a release with ${name} is refused before npm runs`, () => {
    const base = makeEngines(OLD);
    const fake = fakeOutside();
    assert.throws(() => installRelease(base, NEW, archive, fake), /not a valid release/);
    assert.match(fake.logged.join(), detail);
    assert.deepEqual(fake.calls, []);
    assert.deepEqual(releases(base), [OLD]);
  });

test("a failed npm ci removes the new folder", () => {
  const base = makeEngines(OLD);
  const fake = fakeOutside();
  fake.answers.npm = () => bad("npm error at /a/secret/path");
  assert.throws(() => installRelease(base, NEW, makeArchive(), fake), /did not install/);
  assert.deepEqual(releases(base), [OLD]);
  assert.match(fake.logged.join(), /secret\/path/);
});

test("the version in use is never replaced", () => {
  const base = makeEngines(NEW);
  assert.throws(() => installRelease(base, NEW, makeArchive(), fakeOutside()), /in use/);
  assert.deepEqual(releases(base), [NEW]);
});

test("prune keeps the named versions, the one in use and what is not a version", () => {
  const base = makeEngines("0.1.0", "0.0.9", "0.2.0", "0.3.0");
  mkdirSync(join(base, "releases", "my-notes"));
  pruneReleases(base, ["0.2.0", "0.3.0"]);
  assert.deepEqual(releases(base), ["0.1.0", "0.2.0", "0.3.0", "my-notes"]);
});

test("npm writes the git hook only in a checkout, never in a repo above it", () => {
  const { scripts } = JSON.parse(readFileSync(join(REPO, "..", "package.json"), "utf8")) as { scripts: { prepare: string } };
  const parent = mkdtempSync(join(tmpdir(), "brain parent-"));
  const inner = join(parent, "inner");
  mkdirSync(join(inner, "ops", "hooks"), { recursive: true });
  writeFileSync(join(inner, "ops", "hooks", "pre-push"), "#!/bin/sh\n");
  const prepare = () => assert.equal(spawnSync("sh", ["-c", scripts.prepare], { cwd: inner }).status, 0);
  const init = (cwd: string) => assert.equal(spawnSync("git", ["init", "-q"], { cwd }).status, 0);
  init(parent);
  mkdirSync(join(parent, ".git", "hooks"), { recursive: true });
  prepare();
  assert.equal(existsSync(join(parent, ".git", "hooks", "pre-push")), false);
  init(inner);
  mkdirSync(join(inner, ".git", "hooks"), { recursive: true });
  prepare();
  assert.equal(existsSync(join(inner, ".git", "hooks", "pre-push")), true);
});
