import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export const ENGINE_ROOT = join(import.meta.dirname, "..", "..", "..");

export type EngineSource = "release" | "git";

export function engineSource(root = ENGINE_ROOT): EngineSource {
  return existsSync(join(root, "release.json")) && !existsSync(join(root, ".git")) ? "release" : "git";
}

export function stableEngine(root = ENGINE_ROOT): string {
  const releases = dirname(root);
  if (engineSource(root) !== "release" || basename(releases) !== "releases") return root;
  const current = join(dirname(releases), "current");
  return existsSync(current) ? current : root;
}

export function engineVersion(root = ENGINE_ROOT): string {
  return (JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string }).version;
}
