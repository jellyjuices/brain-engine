import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { SOURCE_FILE, SOURCE_ROOTS } from "./quick-gate-related.ts";
import {
  MAX_PARALLEL_STEPS,
  STEP_TIMEOUT_SECONDS,
  planSteps,
  report,
  timeoutMessage,
} from "./quick-gate-plan.ts";

const base = process.argv[2] ?? "staging";
const running = new Set();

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

function list(dir) {
  return existsSync(dir) ? readdirSync(dir).map((name) => `${dir}/${name}`) : [];
}

function sources() {
  const found = new Map();
  for (const dir of SOURCE_ROOTS.filter(existsSync)) {
    for (const name of readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${name}`;
      if (SOURCE_FILE.test(path)) found.set(path, readFileSync(path, "utf8"));
    }
  }
  return found;
}

function killGroup(child) {
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    child.kill("SIGKILL");
  }
}

function runStep(step) {
  return new Promise((done) => {
    const child = spawn(step.cmd, step.args, { detached: true, stdio: ["ignore", "pipe", "pipe"] });
    running.add(child);
    const state = { output: "", timedOut: false };
    function collect(chunk) {
      state.output += chunk;
    }
    function expire() {
      state.timedOut = true;
      killGroup(child);
    }
    const timer = setTimeout(expire, STEP_TIMEOUT_SECONDS * 1000);
    function finish(code) {
      clearTimeout(timer);
      running.delete(child);
      done({
        name: step.name,
        ok: code === 0 && !state.timedOut,
        message: state.timedOut ? timeoutMessage(step) : state.output,
        timedOut: state.timedOut,
      });
    }
    function fail(error) {
      state.output += String(error);
      finish(1);
    }
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.on("error", fail);
    child.on("close", finish);
  });
}

async function runAll(steps) {
  const results = [];
  const queue = [...steps];
  async function worker() {
    for (let step = queue.shift(); step; step = queue.shift()) results.push(await runStep(step));
  }
  await Promise.all(Array.from({ length: MAX_PARALLEL_STEPS }, worker));
  return results;
}

function stop() {
  for (const child of running) killGroup(child);
  process.exit(130);
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);

const icons = spawnSync("node", ["app/scripts/phosphor-icons.ts"], {
  stdio: ["ignore", "ignore", "inherit"],
});
if (icons.status !== 0) {
  console.log("FAIL icons\n1 GATE(S) FAIL");
  process.exit(1);
}

const steps = planSteps(changedFiles(), { exists: existsSync, list, sources });
const results = await runAll(steps);
const order = steps.map((step) => step.name);
results.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
console.log(report(results).join("\n"));
process.exit(results.every((result) => result.ok) ? 0 : 1);
