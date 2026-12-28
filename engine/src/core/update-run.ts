import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { UpdateStepId, UpdateStepState } from "../interface/api-types.ts";
import { currentVersion, pointCurrent, versionsToDelete } from "./engine-layout.ts";
import { configDir } from "./home.ts";
import { downloadRelease, installRelease, type Release, releaseFolder } from "./update-install.ts";
import { UpdateError, updateError, type UpdateSystem } from "./update-system.ts";

export interface UpdateJob extends Release {
  from: string;
  brain: string;
}

type Step = (system: UpdateSystem, job: UpdateJob) => void | "skipped" | Promise<void>;
type Report = (step: UpdateStepId, state: UpdateStepState) => void;

const DEPLOY_MINUTES = 40;
const HEALTH_TRIES = 60;
const MIGRATION = /^\d{4}-\d{2}-\d{2}-(.+)\.ts$/;

export const launchdJob = (name: string) => `gui/${process.getuid?.() ?? 501}/com.brain.${name}`;

function migrations(root: string, version: string): string[] {
  const folder = join(releaseFolder(root, version), "engine", "migrations");
  return existsSync(folder) ? readdirSync(folder).sort().flatMap((file) => MIGRATION.exec(file)?.[1] ?? []) : [];
}

function migrate(system: UpdateSystem, job: UpdateJob): void | "skipped" {
  const known = migrations(job.root, job.from);
  const fresh = migrations(job.root, job.version).filter((name) => !known.includes(name));
  if (!fresh.length) return "skipped";
  const folder = releaseFolder(job.root, job.version);
  for (const name of fresh) {
    const args = ["--disable-warning=ExperimentalWarning", join(folder, "engine", "bin", "brain.ts"), "migrate", name, "--write"];
    const result = system.run(system.node, args, { cwd: folder, env: { ...process.env, BRAIN_HOME: job.brain } });
    if (!result.ok) throw updateError(result.out, "The brain folder could not be made ready for the new version.");
  }
}

function restart(system: UpdateSystem): void {
  const result = system.run("launchctl", ["kickstart", "-k", launchdJob("serve")]);
  if (!result.ok) throw updateError(result.out, "The server on the home server could not be restarted.");
}

async function waitForVersion(system: UpdateSystem, version: string): Promise<boolean> {
  for (let tries = 0; tries < HEALTH_TRIES; tries++) {
    if ((await system.servedVersion()) === version) return true;
    await system.sleep(1000);
  }
  return false;
}

async function checkHealth(system: UpdateSystem, job: UpdateJob): Promise<void> {
  if (!(await waitForVersion(system, job.version))) throw new UpdateError("The new version did not answer after the restart.");
}

function workerIsSet(): boolean {
  const file = process.env.BRAIN_WEB_ENV || join(configDir(), "web.env");
  return existsSync(file) && /^\s*(export\s+)?D1_ID=['"]?\w/m.test(readFileSync(file, "utf8"));
}

function redeploy(system: UpdateSystem, job: UpdateJob): void | "skipped" {
  if (!workerIsSet()) return "skipped";
  const { BRAIN_HOME: _home, BRAIN_ENGINE: _engine, ...env } = process.env;
  const result = system.run("npm", ["run", "deploy"], { cwd: releaseFolder(job.root, job.version), env, minutes: DEPLOY_MINUTES });
  if (!result.ok) throw updateError(result.out, "The app for your devices could not be put online.");
}

function deleteVersion(root: string, version: string): void {
  try {
    rmSync(releaseFolder(root, version), { recursive: true, force: true });
  } catch {}
}

function tidy(_: UpdateSystem, job: UpdateJob): void {
  versionsToDelete(job.root).forEach((version) => deleteVersion(job.root, version));
}

const STEPS: [UpdateStepId, Step][] = [
  ["download", downloadRelease],
  ["install", installRelease],
  ["switch", (_, job) => pointCurrent(job.root, job.version)],
  ["migrate", migrate],
  ["restart", restart],
  ["health", checkHealth],
  ["redeploy", redeploy],
  ["tidy", tidy],
];

const BEFORE_SWITCH = 3;

export const waitingSteps = () => STEPS.map(([id]) => ({ id, state: "waiting" as UpdateStepState }));

async function goBack(system: UpdateSystem, job: UpdateJob): Promise<string> {
  try {
    pointCurrent(job.root, job.from);
    restart(system);
    if (await waitForVersion(system, job.from)) return `Version ${job.from} is back.`;
  } catch {}
  if (currentVersion(job.root) === job.version) return `Version ${job.from} could not be put back.`;
  return `Version ${job.from} is back, but it does not answer. Run brain serve on the home server.`;
}

async function rollBack(system: UpdateSystem, job: UpdateJob): Promise<string> {
  const switched = currentVersion(job.root) === job.version;
  const told = switched ? await goBack(system, job) : `Version ${job.from} still runs.`;
  if (currentVersion(job.root) !== job.version) deleteVersion(job.root, job.version);
  return told;
}

export async function runSteps(system: UpdateSystem, job: UpdateJob, report: Report): Promise<UpdateError | undefined> {
  const switched = currentVersion(job.root) === job.version;
  let now: UpdateStepId = STEPS[0][0];
  try {
    for (const [index, [id, step]] of STEPS.entries()) {
      now = id;
      report(id, "working");
      const done = switched && index < BEFORE_SWITCH ? "skipped" : await step(system, job);
      report(id, done ?? "done");
    }
    return undefined;
  } catch (err) {
    const why = updateError(err, "The update stopped with an error.");
    const told = await rollBack(system, job);
    report(now, "failed");
    return new UpdateError(`${why.message} ${told}`, { cause: why.cause ?? err });
  }
}
