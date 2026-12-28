import { existsSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { basename, dirname, join } from "node:path";

type EngineKind = "checkout" | "release" | "plain";

export interface EngineLayout {
  kind: EngineKind;
  root: string;
}

const KEEP = 2;
const VERSION = /^\d+\.\d+\.\d+$/;
const OWN_FOLDER = join(import.meta.dirname, "..", "..", "..");

export function engineLayout(folder = OWN_FOLDER): EngineLayout {
  const real = realpathSync(folder);
  if (existsSync(join(real, ".git"))) return { kind: "checkout", root: real };
  const inReleases = basename(dirname(real)) === "releases" && VERSION.test(basename(real));
  if (!inReleases) return { kind: "plain", root: real };
  const root = dirname(dirname(real));
  return { kind: existsSync(join(root, ".git")) ? "checkout" : "release", root };
}

export function pointCurrent(root: string, version: string): void {
  if (!installedVersions(root).includes(version)) throw new Error(`Version ${version} is not installed.`);
  const next = join(root, `.current-${process.pid}`);
  rmSync(next, { force: true });
  symlinkSync(join("releases", version), next);
  try {
    renameSync(next, join(root, "current"));
  } catch (err) {
    rmSync(next, { force: true });
    throw err;
  }
}

export function installedVersions(root: string): string[] {
  const releases = join(root, "releases");
  if (!existsSync(releases)) return [];
  return readdirSync(releases, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && VERSION.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
}

export function currentVersion(root: string): string | undefined {
  const link = join(root, "current");
  if (!existsSync(link)) return undefined;
  const version = basename(realpathSync(link));
  return installedVersions(root).includes(version) ? version : undefined;
}

export function versionsToDelete(root: string): string[] {
  const current = currentVersion(root);
  const others = installedVersions(root).filter((version) => version !== current);
  return others.slice(current ? KEEP - 1 : KEEP);
}
