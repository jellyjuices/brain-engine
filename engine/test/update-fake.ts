import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import type { RunResult } from "../src/core/doctor.ts";
import type { Outside } from "../src/update/outside.ts";

export const OLD = "0.1.0";
export const NEW = "0.2.0";
export const FORK = "someone/fork";
const FILES = `https://github.com/${FORK}/releases/download/v${NEW}`;
const STORE = "https://release-assets.githubusercontent.com/file";

export const ok = (out = ""): RunResult => ({ ok: true, out });
export const bad = (out = "it broke"): RunResult => ({ ok: false, out });

export function real(cmd: string, args: string[], cwd?: string): RunResult {
  const done = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  return { ok: done.status === 0, out: `${done.stdout}${done.stderr}` };
}

export const linkOf = (base: string) => basename(realpathSync(join(base, "current")));

export function writeRelease(dir: string, version: string, inside = version): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ version }));
  writeFileSync(join(dir, "release.json"), JSON.stringify({ version: inside, repo: FORK }));
}

export function makeEngines(...versions: string[]): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "brain engines-")));
  for (const version of versions) writeRelease(join(base, "releases", version), version);
  symlinkSync(join("releases", versions[0]), join(base, "current"));
  return base;
}

const plain = new Map<string, Buffer>();

export function makeArchive(change?: (dir: string) => string[], inside = NEW): Buffer {
  if (change) return pack(change, inside);
  const made = plain.get(inside) ?? pack(() => ["."], inside);
  plain.set(inside, made);
  return made;
}

function pack(change: (dir: string) => string[], inside: string): Buffer {
  const root = mkdtempSync(join(tmpdir(), "brain archive-"));
  const dir = join(root, "stage");
  writeRelease(dir, NEW, inside);
  const file = join(root, "a.tar.gz");
  const packed = real("tar", ["-czPf", file, "-C", dir, ...change(dir)]);
  if (!packed.ok) throw new Error(packed.out);
  return readFileSync(file);
}

export const sumsOf = (archive: Buffer, name = `brain-engine-${NEW}.tar.gz`) => `${createHash("sha256").update(archive).digest("hex")}  ${name}\n`;

export interface Fake extends Outside {
  calls: string[];
  logged: string[];
  answers: Record<string, (args: string[], cwd?: string) => RunResult>;
  web: Record<string, () => Response>;
}

export function fakeOutside(archive = makeArchive(), sums = sumsOf(archive)): Fake {
  const fake: Fake = {
    calls: [],
    logged: [],
    answers: {
      tar: (args) => real("tar", args),
      npm: () => ok(),
    },
    web: {
      [`${FILES}/SHA256SUMS`]: () => new Response(sums),
      [`${FILES}/brain-engine-${NEW}.tar.gz`]: () => new Response(null, { status: 302, headers: { location: STORE } }),
      [STORE]: () => new Response(new Uint8Array(archive)),
    },
    fetch: (async (url: string) => {
      const answer = fake.web[url];
      if (!answer) throw new TypeError(`no answer for ${url}`);
      return answer();
    }) as unknown as typeof fetch,
    run(cmd, args, opts) {
      const name = basename(cmd);
      const answer = fake.answers[name];
      if (!answer) throw new Error(`a test must not run ${name}`);
      if (name !== "tar") fake.calls.push([name, ...args.map((a) => (a.startsWith("/") ? `${basename(dirname(a))}/${basename(a)}` : a))].join(" "));
      return answer(args, opts?.cwd);
    },
    sleep: async () => {},
    log: (text) => void fake.logged.push(text),
  };
  return fake;
}
