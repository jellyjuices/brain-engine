import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { downloadRelease, installRelease } from "../src/core/update-install.ts";
import { installedVersions } from "../src/core/engine-layout.ts";
import { fakeDownloads, fakeSystem, installVersion, packRelease, REPO_NAME, tempFolder } from "./update-fake.ts";

const VERSION = "0.2.0";

function engine(): string {
  const root = tempFolder("my engine");
  installVersion(root, "0.1.0");
  return root;
}

const releases = (root: string) => readdirSync(join(root, "releases")).sort();
const wanted = (root: string) => ({ root, repo: REPO_NAME, version: VERSION });

test("a release with a good checksum is unpacked beside the old one and gets its packages", async () => {
  const root = engine();
  const downloads = fakeDownloads(packRelease(VERSION));
  const { calls, system } = fakeSystem(downloads.get);

  await downloadRelease(system, wanted(root));
  installRelease(system, wanted(root));

  assert.deepEqual(downloads.urls, [
    "https://github.com/example-owner/example-repo/releases/download/v0.2.0/SHA256SUMS",
    "https://github.com/example-owner/example-repo/releases/download/v0.2.0/brain-engine-0.2.0.tar.gz",
  ]);
  assert.deepEqual(releases(root), ["0.1.0", VERSION]);
  assert.ok(existsSync(join(root, "releases", VERSION, "release.json")));
  assert.equal(calls.filter((call) => call.line.startsWith("npm ci")).length, 1);
});

const BAD_SUMS = {
  "another checksum": `${"0".repeat(64)}  brain-engine-0.2.0.tar.gz\n`,
  "a list without the file": `${"0".repeat(64)}  brain-engine-0.3.0.tar.gz\n`,
  "an empty list": "",
};

Object.entries(BAD_SUMS).forEach(([name, sums]) => {
  test(`${name} stops the update and leaves nothing behind`, async () => {
    const root = engine();
    const { calls, system } = fakeSystem(fakeDownloads({ ...packRelease(VERSION), sums }).get);

    await assert.rejects(downloadRelease(system, wanted(root)), /does not match its checksum/);

    assert.deepEqual(releases(root), ["0.1.0"]);
    assert.deepEqual(calls, []);
  });
});

test("a network that drops in the middle of the download says so and leaves nothing behind", async () => {
  const root = engine();
  const half = () => new ReadableStream({ start: (c) => c.enqueue(new Uint8Array([1, 2, 3])), pull: (c) => c.error(new TypeError("terminated")) });
  const { system } = fakeSystem((async () => new Response(half())) as unknown as typeof fetch);

  await assert.rejects(downloadRelease(system, wanted(root)), /The download stopped\. Check the network/);

  assert.deepEqual(releases(root), ["0.1.0"]);
});

test("a release that is gone says it could not be downloaded", async () => {
  const { system } = fakeSystem((async () => new Response("gone", { status: 404 })) as unknown as typeof fetch);

  await assert.rejects(downloadRelease(system, wanted(engine())), /Version 0\.2\.0 could not be downloaded/);
});

const FAILURES = {
  "packages that do not install": { answers: { "npm ci": { ok: false, out: "npm error network" } }, reason: /packages could not be installed/ },
  "a full disk": { answers: { "npm ci": { ok: false, out: "npm error code ENOSPC" } }, reason: /no room left on the home server/ },
  "a broken tarball": { answers: { "tar ": { ok: false, out: "tar: Error" } }, reason: /could not be unpacked/ },
};

Object.entries(FAILURES).forEach(([name, { answers, reason }]) => {
  test(`${name}: the version is not installed and the reason is plain`, async () => {
    const root = engine();
    const { system } = fakeSystem(fakeDownloads(packRelease(VERSION)).get, answers);
    await downloadRelease(system, wanted(root));

    assert.throws(() => installRelease(system, wanted(root)), reason);

    assert.deepEqual(releases(root), ["0.1.0"]);
  });
});

test("a tarball that holds another version is not installed", async () => {
  const root = engine();
  const { system } = fakeSystem(fakeDownloads(packRelease(VERSION, { claims: "0.9.0" })).get);
  await downloadRelease(system, wanted(root));

  assert.throws(() => installRelease(system, wanted(root)), /a different version/);

  assert.deepEqual(releases(root), ["0.1.0"]);
});

test("a half-unpacked folder from an earlier run is not a version and is replaced", async () => {
  const root = engine();
  mkdirSync(join(root, "releases", ".next-0.1.9", "brain-engine-0.1.9"), { recursive: true });
  mkdirSync(join(root, "releases", VERSION));
  writeFileSync(join(root, "releases", VERSION, "leftover.txt"), "old");
  const { system } = fakeSystem(fakeDownloads(packRelease(VERSION)).get);

  await downloadRelease(system, wanted(root));
  installRelease(system, wanted(root));

  assert.deepEqual(releases(root), ["0.1.0", VERSION]);
  assert.deepEqual(installedVersions(root), [VERSION, "0.1.0"]);
  assert.equal(existsSync(join(root, "releases", VERSION, "leftover.txt")), false);
});
