import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const base = process.argv[2] ?? "staging";

function git(...args) {
  const out = spawnSync("git", args, { encoding: "utf8" });
  return out.status === 0 ? out.stdout.split("\n").filter(Boolean) : null;
}

function changedFiles() {
  const fork = git("merge-base", "HEAD", base) ?? git("merge-base", "HEAD", "main");
  if (!fork) throw new Error(`quick-gate: no merge base with ${base} or main`);
  const names = new Set([
    ...git("diff", "--name-only", fork[0]),
    ...git("ls-files", "--others", "--exclude-standard"),
  ]);
  return [...names].filter((f) => existsSync(f));
}

const files = changedFiles();
const pick = (re) => files.filter((f) => re.test(f));
const formatted = pick(/^(app|worker\/src|worker\/test)\//);
const linted = pick(/^(app|worker\/src|worker\/test)\/.*\.(ts|tsx|js|mjs)$/);
const styles = pick(/^app\/src\/.*\.css$/);
const appFiles = pick(/^app\/.*\.(ts|tsx|css)$/).map((f) => resolve(f));
const nodeTests = pick(/^(engine|worker)\/test\/.*\.test\.ts$/);
const shared = files.some((f) => f.startsWith("engine/shared/"));

const projects = new Set();
if (shared || files.some((f) => f.startsWith("engine/"))) projects.add("engine");
if (shared || files.some((f) => f.startsWith("app/")))
  projects.add("app").add("app/tsconfig.design.json");
if (shared || files.some((f) => f.startsWith("worker/"))) projects.add("worker");

const steps = [
  formatted.length && ["prettier", ["--check", "--ignore-unknown", ...formatted]],
  linted.length && ["oxlint", ["--threads=2", "-c", "app/.oxlintrc.json", ...linted]],
  styles.length && ["stylelint", styles],
  ...[...projects].map((p) => ["tsc", ["--noEmit", "-p", p]]),
  ["node", ["ops/scripts/size-check.mjs", "app/src", "engine/src", "engine/bin", "worker/src"]],
  appFiles.length && ["vitest", ["related", "--run", "--root", "app", ...appFiles]],
  nodeTests.length && [
    "node",
    ["--disable-warning=ExperimentalWarning", "--test", "--test-concurrency=1", ...nodeTests],
  ],
].filter(Boolean);

console.log(`quick-gate: ${files.length} changed file(s) since ${base}`);
let failed = 0;
for (const [cmd, args] of steps) {
  const bin = cmd === "node" ? "node" : `node_modules/.bin/${cmd}`;
  const run = spawnSync("nice", ["-n", "10", bin, ...args], { stdio: "inherit" });
  if (run.status !== 0) {
    failed += 1;
    console.log(`quick-gate: ${cmd} failed`);
  }
}
console.log(failed ? `quick-gate: ${failed} step(s) failed` : "quick-gate: all steps passed");
process.exit(failed ? 1 : 0);
