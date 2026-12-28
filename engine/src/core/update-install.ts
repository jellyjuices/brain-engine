import { createHash } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { UpdateError, updateError, type UpdateSystem } from "./update-system.ts";

export interface Release {
  root: string;
  repo: string;
  version: string;
}

const STAGE = ".next-";
const DOWNLOAD_MS = 10 * 60_000;
const INSTALL_MINUTES = 15;

export const releaseFolder = (root: string, version: string) => join(root, "releases", version);
const stageFolder = (r: Release) => releaseFolder(r.root, `${STAGE}${r.version}`);
const topFolder = (r: Release) => `brain-engine-${r.version}`;
const tarball = (r: Release) => `${topFolder(r)}.tar.gz`;

function clearStages(root: string): void {
  const releases = join(root, "releases");
  if (!existsSync(releases)) return;
  readdirSync(releases)
    .filter((name) => name.startsWith(STAGE))
    .forEach((name) => rmSync(join(releases, name), { recursive: true, force: true }));
}

async function fetchFile(system: UpdateSystem, r: Release, name: string): Promise<string> {
  const url = `https://github.com/${r.repo}/releases/download/v${r.version}/${name}`;
  const res = await system.fetch(url, { headers: { "User-Agent": "brain-engine" }, signal: AbortSignal.timeout(DOWNLOAD_MS) });
  if (!res.ok || !res.body) throw new UpdateError(`Version ${r.version} could not be downloaded. Try again later.`);
  const path = join(stageFolder(r), name);
  await pipeline(Readable.fromWeb(res.body as ReadableStream),createWriteStream(path));
  return path;
}

function listedSum(sums: string, name: string): string | undefined {
  const lines = sums.split("\n").map((line) => /^([0-9a-f]{64}) [ *](.+)$/i.exec(line.trim()));
  return lines.find((match) => match?.[2] === name)?.[1].toLowerCase();
}

export async function downloadRelease(system: UpdateSystem, r: Release): Promise<void> {
  try {
    clearStages(r.root);
    mkdirSync(stageFolder(r), { recursive: true });
    const sums = await fetchFile(system, r, "SHA256SUMS");
    const file = await fetchFile(system, r, tarball(r));
    const sum = createHash("sha256").update(readFileSync(file)).digest("hex");
    if (sum !== listedSum(readFileSync(sums, "utf8"), tarball(r))) throw new UpdateError("The download does not match its checksum, so it was not installed. Try again later.");
  } catch (err) {
    clearStages(r.root);
    throw updateError(err, "The download stopped. Check the network on the home server, then try again.");
  }
}

function unpack(system: UpdateSystem, r: Release): string {
  const stage = stageFolder(r);
  const folder = join(stage, topFolder(r));
  const tar = system.run("tar", ["-xzf", join(stage, tarball(r)), "-C", stage]);
  if (!tar.ok) throw updateError(tar.out, "The download could not be unpacked. Try again later.");
  const about = JSON.parse(readFileSync(join(folder, "release.json"), "utf8")) as { version?: string };
  if (about.version !== r.version) throw new UpdateError("The download is a different version, so it was not installed.");
  return folder;
}

export function installRelease(system: UpdateSystem, r: Release): void {
  try {
    const folder = unpack(system, r);
    const npm = system.run("npm", ["ci", "--include=dev", "--no-audit", "--no-fund"], { cwd: folder, minutes: INSTALL_MINUTES });
    if (!npm.ok) throw updateError(npm.out, "The new version's packages could not be installed. Check the network on the home server, then try again.");
    rmSync(releaseFolder(r.root, r.version), { recursive: true, force: true });
    renameSync(folder, releaseFolder(r.root, r.version));
  } catch (err) {
    throw updateError(err, "The new version could not be installed. Try again later.");
  } finally {
    clearStages(r.root);
  }
}
