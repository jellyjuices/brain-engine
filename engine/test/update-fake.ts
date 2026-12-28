import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { currentVersion, pointCurrent } from "../src/core/engine-layout.ts";
import type { RunOptions, UpdateSystem } from "../src/core/update-system.ts";
import "./fixture.ts";

export const REPO_NAME = "example-owner/example-repo";

interface Call{
  line: string;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
}

type Answer = { ok: boolean; out: string };
const FINE: Answer = { ok: true, out: "" };

export const tempFolder = (name: string) => {
  const folder = join(realpathSync(mkdtempSync(join(tmpdir(), "brain-update-"))), name);
  mkdirSync(folder);
  return folder;
};

function writeVersion(folder: string, version: string, migrations: string[]): void {
  mkdirSync(join(folder, "engine", "migrations"), { recursive: true });
  writeFileSync(join(folder, "release.json"), JSON.stringify({ version, repo: REPO_NAME }));
  migrations.forEach((name) => writeFileSync(join(folder, "engine", "migrations", name), ""));
}

export function installVersion(engine: string, version: string, migrations: string[] = []): void {
  writeVersion(join(engine, "releases", version), version, migrations);
}

export interface ReleaseFiles {
  tar: Buffer;
  sums: string;
}

export function packRelease(version: string, { claims = version, migrations = [] as string[] } = {}): ReleaseFiles {
  const folder = tempFolder("pack");
  const name = `brain-engine-${version}`;
  writeVersion(join(folder, name), claims, migrations);
  spawnSync("tar", ["-czf", join(folder, "out.tar.gz"), "-C", folder, name]);
  const tar = readFileSync(join(folder, "out.tar.gz"));
  return { tar, sums: `${createHash("sha256").update(tar).digest("hex")}  ${name}.tar.gz\n` };
}

export function fakeDownloads(files: ReleaseFiles) {
  const urls: string[] = [];
  const get = (async (url: string) => {
    urls.push(url);
    return url.endsWith("SHA256SUMS") ? new Response(files.sums) : new Response(new Uint8Array(files.tar));
  }) as unknown as typeof fetch;
  return { urls, get };
}

export function fakeSystem(get: typeof fetch, answers: Record<string, Answer | (() => Answer)> = {}) {
  const calls: Call[] = [];
  const run = (cmd: string, args: string[], options: RunOptions = {}): Answer => {
    const line = [cmd, ...args].join(" ");
    calls.push({ line, cwd: options.cwd, env: options.env });
    const key = Object.keys(answers).find((part) => line.includes(part));
    const answer = key ? answers[key] : undefined;
    if (answer) return typeof answer === "function" ? answer() : answer;
    return cmd === "tar" ? { ok: spawnSync(cmd, args).status === 0, out: "" } : FINE;
  };
  const system: UpdateSystem = { node: "/opt/node/bin/node", fetch: get, run, servedVersion: async () => undefined, sleep: async () => {} };
  return { calls, system };
}

export function releaseInstall(from = "0.1.0", migrations: string[] = []): string {
  const engine = tempFolder("my engine");
  installVersion(engine, from, migrations);
  pointCurrent(engine, from);
  return engine;
}

export function servedByCurrent(engine: string, broken: string[] = []): UpdateSystem["servedVersion"] {
  return async () => {
    const version = currentVersion(engine);
    return version && broken.includes(version) ? undefined : version;
  };
}
