import type { TestContext } from "node:test";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeBrain } from "./fixture.ts";
import { bad, type Fake, fakeOutside, FORK, linkOf, makeArchive, makeEngines, NEW, ok, OLD, real } from "./update-fake.ts";
import { changeFiles } from "../src/core/log.ts";
import type { JobOptions } from "../src/update/job.ts";
import type { SavedRun } from "../src/update/run-state.ts";

const HEALTH = "http://127.0.0.1:8787/api/health";
const NOTE = "areas/health.md";
export const ADD = "inbox/from-a-device.md";
export const INSTALLED = ["com.brain.daily", "com.brain.pull", "com.brain.serve"];
export const JOB_VALUES: Record<string, string> = {
  NODE: "/opt/node 22/bin/node",
  NODE_DIR: "/opt/node 22/bin",
  GIT_DIR: "/opt/git/bin",
  ENGINE: "/engines/current",
  BRAIN_HOME: "/homes/sample/my brain",
  LOGS: "/homes/sample/logs",
  CONFIG: "/homes/sample/my brain/.config",
  CLOUDFLARED: "/opt/tools/cloudflared",
  CLOUDFLARED_DIR: "/opt/tools",
};
export const MIGRATED = "Changed by the migration.\n";

export interface World {
  root: string;
  base: string;
  fake: Fake;
  opts: JobOptions;
  broken: Set<string>;
  loaded: Set<string>;
  agentsDir: string;
  busy?: string;
  waitingAdd?: string;
  pull: () => void;
  seen: SavedRun[];
  git: (...args: string[]) => string;
  note: () => string;
  addToNote: (text: string) => void;
  migrate: () => void;
  saved: () => SavedRun;
}

function setEnv(t: TestContext, values: Record<string, string>): void {
  for (const [key, value] of Object.entries(values)) {
    process.env[key] = value;
    t.after(() => delete process.env[key]);
  }
}

let template: string | undefined;

function gitTemplate(): string {
  const root = makeBrain();
  writeFileSync(join(root, ".gitignore"), ".brain/*\n!.brain/settings.json\n!.brain/never-subjects.txt\n");
  for (const args of [["init", "-q"], ["config", "user.name", "Sample"], ["config", "user.email", "sample@example.com"], ["add", "-A"], ["commit", "-q", "-m", "start"]]) {
    const done = real("git", args, root);
    if (!done.ok) throw new Error(done.out);
  }
  return root;
}

function gitBrain(): string {
  template ??= gitTemplate();
  const root = mkdtempSync(join(tmpdir(), "brain-test-"));
  cpSync(template, root, { recursive: true });
  return root;
}

function launchd(w: World) {
  return ([verb, target, plist]: string[]) => {
    const label = (plist ?? target).split("/").pop()!.replace(".plist", "");
    if (verb === "print") return w.loaded.has(label) ? ok(`\tstate = ${label === w.busy ? "running" : "not running"}\n\t\tstate = active\n`) : bad();
    if (verb === "bootout") w.loaded.delete(label);
    if (verb === "bootstrap") w.loaded.add(label);
    if (verb === "bootstrap") w.pull();
    return ok();
  };
}

export function makeWorld(t: TestContext, archive = makeArchive()): World {
  const root = gitBrain();
  const base = makeEngines(OLD);
  const dir = mkdtempSync(join(tmpdir(), "brain world-"));
  for (const job of INSTALLED) writeFileSync(join(dir, `${job}.plist`), "<plist/>");
  writeFileSync(join(dir, "web.env"), "D1_ID=made-up\n");
  setEnv(t, { BRAIN_UPDATES_FROM: FORK, BRAIN_WEB_ENV: join(dir, "web.env") });
  const fake = fakeOutside(archive);
  const runFile = join(root, ".brain", "update-run.json");
  const w: World = {
    root,
    base,
    fake,
    opts: { outside: fake, engine: join(base, "releases", OLD), agentsDir: dir },
    broken: new Set(),
    loaded: new Set(INSTALLED),
    agentsDir: dir,
    pull: () => {
      if (!w.waitingAdd || !w.loaded.has("com.brain.pull")) return;
      writeFileSync(join(root, ADD), w.waitingAdd);
      w.waitingAdd = undefined;
    },
    seen: [],
    git: (...args) => real("git", ["-C", root, ...args]).out.trim(),
    note: () => readFileSync(join(root, NOTE), "utf8"),
    addToNote: (text) => appendFileSync(join(root, NOTE), text),
    migrate: () => changeFiles(root, [NOTE], "migrate", () => w.addToNote(MIGRATED)),
    saved: () => JSON.parse(readFileSync(runFile, "utf8")) as SavedRun,
  };
  fake.web[HEALTH] = () => {
    const version = linkOf(base);
    if (!w.loaded.has("com.brain.serve") || w.broken.has(version)) throw new TypeError("fetch failed");
    return new Response(JSON.stringify({ ok: true, version }));
  };
  const look = <T>(answer: T): T => (w.seen.push(w.saved()), answer);
  Object.assign(fake.answers, {
    git: (args: string[]) => real("git", args),
    launchctl: launchd(w),
    npm: () => look(ok()),
    node: () => (w.migrate(), look(ok())),
    bash: () => look(ok()),
    wrangler: () => look(ok()),
  });
  setLatest(root, NEW);
  return w;
}

export function setLatest(root: string, latest: string): void {
  real("mkdir", ["-p", join(root, ".brain")]);
  writeFileSync(join(root, ".brain", "update.json"), JSON.stringify({ latest }));
}
