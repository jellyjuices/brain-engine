import { execFileSync } from "node:child_process";
import { appendFileSync, chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { writeAtomic } from "../src/core/files.ts";
import { oldConfigDir, POINTER_KEYS } from "../src/core/home.ts";

const IGNORE_LINE = ".config/";
const SETTINGS = ".claude/settings.json";
const DENY = ["Read(./.config/**)", "Edit(./.config/**)", "Write(./.config/**)"];
const SKIP = new Set(["env", ".DS_Store"]);

export interface ConfigResult {
  changes: string[];
  byHand: string[];
  wrote: boolean;
}

interface Plan extends ConfigResult {
  move: string[];
  dupes: string[];
  envRest: string[];
  pointer: string[];
  ignore: boolean;
  deny: string[];
}

const keyOf = (line: string) => /^([A-Z0-9_]+)=/.exec(line)?.[1];
const isPointer = (line: string) => (POINTER_KEYS as readonly string[]).includes(keyOf(line) ?? "");
const readLines = (file: string) => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((l) => l.trim()) : []);

function missingDeny(root: string): string[] | undefined {
  const file = join(root, SETTINGS);
  if (!existsSync(file)) return [];
  try {
    const deny: string[] = JSON.parse(readFileSync(file, "utf8")).permissions?.deny ?? [];
    return DENY.filter((d) => !deny.includes(d));
  } catch {
    return undefined;
  }
}

function sortFile(p: Plan, name: string, from: string, to: string): void {
  if (!existsSync(to)) p.move.push(name);
  else if (readFileSync(from).equals(readFileSync(to))) p.dupes.push(name);
  else p.byHand.push(`${name}: a different copy is already in .config/, so both stay`);
}

function scanFiles(p: Plan, oldDir: string, newDir: string): void {
  for (const e of readdirSync(oldDir, { withFileTypes: true }).filter((x) => !SKIP.has(x.name))) {
    if (e.isFile()) sortFile(p, e.name, join(oldDir, e.name), join(newDir, e.name));
    else p.byHand.push(`${e.name}: a folder, move it into .config/ by hand`);
  }
}

function scanEnv(p: Plan, oldDir: string, newDir: string): void {
  const env = readLines(join(oldDir, "env"));
  const have = new Set(readLines(join(newDir, "env")).map(keyOf));
  p.pointer = env.filter(isPointer);
  p.envRest = env.filter((l) => !isPointer(l) && !have.has(keyOf(l)));
}

function scanBrain(p: Plan, root: string): void {
  p.ignore = !readLines(join(root, ".gitignore")).some((l) => l.trim() === IGNORE_LINE);
  const deny = missingDeny(root);
  if (deny === undefined) p.byHand.push(`${SETTINGS}: not valid JSON, add ${DENY.join(", ")} to permissions.deny by hand`);
  p.deny = deny ?? [];
}

function describe(p: Plan, oldDir: string): string[] {
  const ignore = p.ignore ? [`.gitignore: add ${IGNORE_LINE}, so git never holds a key`] : [];
  const deny = p.deny.length ? [`${SETTINGS}: helpers may not read or change .config/`] : [];
  const env = p.envRest.length ? [`env: ${p.envRest.length} lines move to .config/env. NODE, BRAIN_HOME and BRAIN_ENGINE stay in ${oldDir}/env`] : [];
  return [...ignore, ...deny, ...p.move.map((f) => `${f}: move to .config/`), ...p.dupes.map((f) => `${f}: same copy is already in .config/, delete the old one`), ...env];
}

function plan(root: string, oldDir: string): Plan {
  const newDir = join(root, ".config");
  const p: Plan = { changes: [], byHand: [], wrote: false, move: [], dupes: [], envRest: [], pointer: [], ignore: false, deny: [] };
  if (!existsSync(oldDir)) return p;
  scanFiles(p, oldDir, newDir);
  scanEnv(p, oldDir, newDir);
  scanBrain(p, root);
  p.changes = describe(p, oldDir);
  return p;
}

function git(root: string, ...args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

function assertIgnored(root: string): void {
  if (!existsSync(join(root, ".git"))) return;
  try {
    git(root, "check-ignore", "-q", ".config/env");
  } catch {
    throw new Error("git does not ignore .config/ in this brain. Nothing moved. Add .config/ to .gitignore and run this again.");
  }
  if (git(root, "ls-files", ".config").trim()) throw new Error("git already holds files in .config/. Nothing moved. Run: git rm -r --cached .config");
}

function moveFile(from: string, to: string): void {
  try {
    renameSync(from, to);
  } catch {
    copyFileSync(from, to);
    unlinkSync(from);
  }
  chmodSync(to, 0o600);
}

function addIgnoreLine(file: string): void {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  appendFileSync(file, `${text && !text.endsWith("\n") ? "\n" : ""}${IGNORE_LINE}\n`);
}

function apply(root: string, oldDir: string, p: Plan): void {
  const newDir = join(root, ".config");
  if (p.ignore) addIgnoreLine(join(root, ".gitignore"));
  assertIgnored(root);
  mkdirSync(newDir, { recursive: true, mode: 0o700 });
  chmodSync(newDir, 0o700);
  for (const f of p.move) moveFile(join(oldDir, f), join(newDir, f));
  for (const f of p.dupes) unlinkSync(join(oldDir, f));
  if (p.envRest.length) {
    appendFileSync(join(newDir, "env"), `${p.envRest.join("\n")}\n`, { mode: 0o600 });
    chmodSync(join(newDir, "env"), 0o600);
    writeAtomic(join(oldDir, "env"), `${p.pointer.join("\n")}\n`);
  }
  if (p.deny.length) {
    const file = join(root, SETTINGS);
    const json = JSON.parse(readFileSync(file, "utf8"));
    json.permissions = { ...json.permissions, deny: [...(json.permissions?.deny ?? []), ...p.deny] };
    writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
  }
}

export function migrateConfig(root: string, opts: { write?: boolean; oldDir?: string } = {}): ConfigResult {
  const oldDir = opts.oldDir ?? oldConfigDir();
  const p = plan(root, oldDir);
  const result = { changes: p.changes, byHand: p.byHand, wrote: false };
  if (!opts.write || !p.changes.length) return result;
  apply(root, oldDir, p);
  return { ...result, wrote: true };
}

export function runConfig(root: string, write: boolean, say: (s: string) => void): number {
  if (process.env.BRAIN_CONFIG) {
    say(`BRAIN_CONFIG is set to ${process.env.BRAIN_CONFIG}, so the keys stay there. Unset it to move them into the brain.`);
    return 1;
  }
  let r: ConfigResult;
  try {
    r = migrateConfig(root, { write });
  } catch (err) {
    say((err as Error).message);
    return 1;
  }
  if (!r.changes.length && !r.byHand.length) say("The keys are already in this brain's .config/ folder. Nothing to change.");
  for (const c of [...r.changes, ...r.byHand]) say(c);
  if (r.changes.length && !write) say("Dry run. Add --write to apply.");
  if (r.wrote) say("Next: restart the server, and run ops/setup.sh --no-install --no-keys so the tunnel job reads the new folder.");
  return 0;
}
