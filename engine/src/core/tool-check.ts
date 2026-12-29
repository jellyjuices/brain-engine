import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, matchesGlob, relative, resolve, sep } from "node:path";
import { seeingAll } from "./ai-view.ts";
import { holdsPrivateWord, lockedNotes } from "./locked.ts";
import { goneLocked } from "./locked-gone.ts";
import { LOG_FILE, NOTE_DIRS } from "./notes.ts";
import { AI_OFF, readPrivacy } from "./privacy.ts";

export interface ToolCall {
  tool: string;
  cwd: string;
  project: string;
  input: Record<string, unknown>;
}

interface Scope {
  root: string;
  cwd: string;
  locked: Set<string>;
  present: Set<string>;
}

const OPEN_TOPS = new Set([".claude", ".schema", ".templates", ".gitignore", "agents.md", "claude.md"]);
const UNSEARCHED = new Set([".git", ".brain", ".reports", ".backup", ".config", "node_modules"]);
const SHELLS = new Set(["Bash", "PowerShell", "Monitor"]);
const SAFE_COMMAND = /^\s*brain (index|help)\s*$/;
const UNSURE_PATTERN = /\\[wW]/;

const LOCKED = "This reaches a locked note, so it is not allowed. Ask the owner, or use the brain tools.";

const key = (path: string): string => path.normalize("NFC").toLowerCase();
const given = (value: unknown): string => (typeof value === "string" ? value : "");

function real(path: string): string {
  return existsSync(path) ? realpathSync.native(path) : path;
}

function inside(folder: string, path: string): string | undefined {
  const rel = relative(key(folder), key(path)).split(sep).join("/");
  return rel === ".." || rel.startsWith("../") || isAbsolute(rel) ? undefined : rel;
}

const topOf = (rel: string): string => rel.split("/")[0]!;
const isNote = (rel: string): boolean => rel.endsWith(".md") && NOTE_DIRS.some((dir) => key(dir) === topOf(rel));

function isHiddenData(rel: string): boolean {
  const top = topOf(rel);
  return top.startsWith(".") && top !== ".archive" && !OPEN_TOPS.has(top);
}

function sealedText({ locked }: Scope, rel: string, full: string): string | undefined {
  const isOpen = OPEN_TOPS.has(topOf(rel)) || (isNote(rel) && !locked.has(rel));
  if (isOpen) return undefined;
  const text = readFileSync(full, "utf8");
  if (locked.has(rel)) return text;
  const isTelling = (line: string) => holdsPrivateWord(line) || [...locked].some((path) => key(line).includes(path));
  const telling = text.split("\n").filter(isTelling);
  if (!telling.length) return undefined;
  return rel === key(LOG_FILE) ? telling.join("\n") : text;
}

function fileRefusal(scope: Scope, path: string): string | undefined {
  const full = real(resolve(scope.cwd, path));
  const rel = inside(scope.root, full);
  if (!rel) return undefined;
  if (scope.locked.has(rel) || (scope.locked.size && isHiddenData(rel))) return LOCKED;
  const isFile = existsSync(full) && statSync(full).isFile();
  return isFile && sealedText(scope, rel, full) !== undefined ? LOCKED : undefined;
}

function filesUnder(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const full = join(path, entry.name);
    if (entry.isDirectory()) return UNSEARCHED.has(entry.name) ? [] : filesUnder(full);
    return entry.isFile() ? [full] : [];
  });
}

function baseOf(scope: Scope, path: unknown): string | undefined {
  const base = real(resolve(scope.cwd, given(path) || "."));
  if (inside(base, scope.root) !== undefined) return scope.root;
  return inside(scope.root, base) !== undefined && existsSync(base) ? base : undefined;
}

function matcher({ pattern, multiline, "-i": anyCase }: Record<string, unknown>): ((text: string) => boolean) | undefined {
  const source = given(pattern).replace(/\\[bB]/g, "");
  if (UNSURE_PATTERN.test(source)) return undefined;
  try {
    const regex = new RegExp(source, `um${anyCase ? "i" : ""}${multiline ? "s" : ""}`);
    return (text) => regex.test(text);
  } catch {
    return undefined;
  }
}

function searchRefusal(scope: Scope, input: Record<string, unknown>): string | undefined {
  const base = baseOf(scope, input.path);
  if (!base) return undefined;
  const from = inside(scope.root, base)!;
  if (scope.locked.size && from && isHiddenData(from)) return LOCKED;
  const matches = matcher(input);
  const isHit = (full: string) => {
    const text = sealedText(scope, inside(scope.root, full)!, full);
    return text !== undefined && (!matches || matches(text));
  };
  if (!filesUnder(base).some(isHit)) return undefined;
  return matches ? `${LOCKED} Search a narrower folder, or other words.` : `${LOCKED} Search for plain words.`;
}

function listRefusal(scope: Scope, { path, pattern }: Record<string, unknown>): string | undefined {
  const base = real(resolve(scope.cwd, given(path) || "."));
  const wanted = key(given(pattern) || "**").replaceAll(".archive", "archive");
  const isListed = (rel: string) => {
    const full = join(key(scope.root), rel);
    const within = inside(base, full);
    if (within === undefined) return false;
    const target = isAbsolute(wanted) ? full : within;
    const shown = wanted.includes("/") ? target : target.split("/").pop()!;
    return matchesGlob(shown.replaceAll(".archive", "archive"), wanted);
  };
  return [...scope.present].some(isListed) ?`${LOCKED} List a narrower folder.` : undefined;
}

function shellRefusal({ locked }: Scope, { command }: Record<string, unknown>): string | undefined {
  if (!locked.size || SAFE_COMMAND.test(given(command))) return undefined;
  return "A note is locked, so shell commands are not allowed here. Use the Read, Grep and Glob tools, or the brain tools.";
}

type Check = (scope: Scope, input: Record<string, unknown>) => string | undefined;

const oneFile: Check = (scope, { file_path, notebook_path }) => {
  const path = given(file_path) || given(notebook_path);
  return path ? fileRefusal(scope, path) : undefined;
};

const CHECKS: Record<string, Check> = {
  Read: oneFile,
  Edit: oneFile,
  MultiEdit: oneFile,
  Write: oneFile,
  NotebookRead: oneFile,
  NotebookEdit: oneFile,
  Grep: searchRefusal,
  Glob: listRefusal,
  LS: listRefusal,
};

const isOtherServer = (tool: string): boolean => tool.startsWith("mcp__") && !tool.startsWith("mcp__brain__");

function lockedRefusal(scope: Scope, { tool, input }: ToolCall): string | undefined {
  if (SHELLS.has(tool)) return shellRefusal(scope, input);
  if (isOtherServer(tool) && scope.locked.size) return "A note is locked, so only the brain tools are allowed here.";
  return CHECKS[tool]?.(scope, input);
}

export function toolRefusal(root: string, call: ToolCall): string | undefined {
  const { ai, words } = readPrivacy();
  if (!ai) return `${AI_OFF}. The owner can turn it on in Settings.`;
  const home = real(root);
  if (key(real(call.project)) !== key(home)) return "This folder is not the one that brain serve holds, so nothing can be checked.";
  if (!words.length) return undefined;
  const [present, gone] = seeingAll(() => [[...lockedNotes(root, words).keys()].map(key), goneLocked(root, words).map(key)]);
  return lockedRefusal({ root: home, cwd: call.cwd, locked: new Set([...present!, ...gone!]), present: new Set(present) }, call);
}
