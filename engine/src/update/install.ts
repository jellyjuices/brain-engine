import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { must, type Outside, UpdateError } from "./outside.ts";

const VERSION = /^\d+\.\d+\.\d+$/;
const UTF8 = { LC_ALL: "en_US.UTF-8" };

const BAD_ARCHIVE = "The download is not a valid release, so nothing changed.";
const NO_PACKAGES = "The parts that the new version needs did not install.";

const releaseDir = (base: string, version: string) => join(base, "releases", version);

const leavesFolder = (name: string) => name.startsWith("/") || name.split("/").includes("..");

function checkEntries(file: string, outside: Outside): void {
  const list = (flags: string) => must(outside, BAD_ARCHIVE, "tar", [flags, file], { env: UTF8 }).split("\n").filter(Boolean);
  const escaping = list("-tzf").find(leavesFolder);
  const special = list("-tvzf").find((line) => !/^[-d]/.test(line));
  if (!escaping && !special) return;
  outside.log(`The release holds an entry that is not allowed: ${escaping ?? special}`);
  throw new UpdateError(BAD_ARCHIVE);
}

function unpack(archive: Buffer, dir: string, outside: Outside): void {
  const temp = mkdtempSync(join(tmpdir(), "brain-update-"));
  try {
    const file = join(temp, "release.tar.gz");
    writeFileSync(file, archive);
    checkEntries(file, outside);
    must(outside, BAD_ARCHIVE, "tar", ["-xzf", file, "-C", dir], { env: UTF8 });
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function versionIn(file: string): unknown {
  try {
    return (JSON.parse(readFileSync(file, "utf8")) as { version?: unknown } | null)?.version;
  } catch {
    return undefined;
  }
}

function checkVersion(dir: string, version: string, outside: Outside): void {
  for (const name of ["package.json", "release.json"]) {
    const found = versionIn(join(dir, name));
    if (found === version) continue;
    outside.log(`${name} says version ${String(found)}, not ${version}`);
    throw new UpdateError(BAD_ARCHIVE);
  }
}

export function removeRelease(base: string, version: string): void {
  const dir = releaseDir(base, version);
  const current = join(base, "current");
  if (existsSync(current) && existsSync(dir) && realpathSync(current) === realpathSync(dir)) throw new Error(`Version ${version} is in use`);
  rmSync(dir, { recursive: true, force: true });
}

export function installRelease(base: string, version: string, archive: Buffer, outside: Outside): string {
  if (!VERSION.test(version)) throw new UpdateError(BAD_ARCHIVE);
  const dir = releaseDir(base, version);
  removeRelease(base, version);
  mkdirSync(dir, { recursive: true });
  try {
    unpack(archive, dir, outside);
    checkVersion(dir, version, outside);
    must(outside, NO_PACKAGES, "npm", ["ci", "--include=dev", "--no-audit", "--no-fund"], { cwd: dir, minutes: 15 });
    return dir;
  } catch (err) {
    removeRelease(base, version);
    throw err;
  }
}

export function switchTo(base: string, version: string): void {
  const next = join(base, ".current-next");
  rmSync(next, { force: true });
  symlinkSync(join("releases", version), next);
  renameSync(next, join(base, "current"));
}

export function pruneReleases(base: string, keep: string[]): void {
  const old = readdirSync(join(base, "releases"), { withFileTypes: true }).filter((entry) => entry.isDirectory() && VERSION.test(entry.name) && !keep.includes(entry.name));
  const current = realpathSync(join(base, "current"));
  for (const { name } of old) if (realpathSync(releaseDir(base, name)) !== current) removeRelease(base, name);
}
