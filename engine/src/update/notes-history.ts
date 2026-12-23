import { readLog } from "../core/log.ts";
import { LOG_FILE } from "../core/notes.ts";
import { must, type Outside } from "./outside.ts";

const NOT_SAVED = "Your notes could not be saved in their history, so the update stopped.";

const inBrain = (root: string, ...args: string[]) => ["-C", root, ...args];

export function saveNotes(root: string, message: string, outside: Outside): string | undefined {
  must(outside, NOT_SAVED, "git", inBrain(root, "add", "-A"));
  if (outside.run("git", inBrain(root, "diff", "--cached", "--quiet")).ok) return undefined;
  must(outside, NOT_SAVED, "git", inBrain(root, "commit", "-q", "-m", message));
  return must(outside, NOT_SAVED, "git", inBrain(root, "rev-parse", "HEAD")).trim();
}

function filesInStatus(root: string, outside: Outside): string[] {
  const status = must(outside, NOT_SAVED, "git", inBrain(root, "status", "--porcelain", "-z", "--no-renames", "--untracked-files=all"));
  return status.split("\0").filter(Boolean).map((entry) => entry.slice("XY ".length));
}

export function filesLoggedAfter(root: string, count: number): string[] {
  const entries = readLog(root);
  const files = entries.slice(0, entries.length - count).flatMap(({ undo = [] }) => undo.map(({ path }) => path));
  return files.length ? [...files, LOG_FILE] : [];
}

export function saveFiles(root: string, files: string[], message: string, outside: Outside): string | undefined {
  const wanted = new Set(files.map((file) => file.normalize("NFC")));
  const changed = filesInStatus(root, outside).filter((file) => wanted.has(file.normalize("NFC")));
  if (!changed.length) return undefined;
  const git = (...args: string[]) => must(outside, NOT_SAVED, "git", inBrain(root, "--literal-pathspecs", ...args));
  git("add", "-A", "--", ...changed);
  git("commit", "-q", "-m", message, "--only", "--", ...changed);
  return git("rev-parse", "HEAD").trim();
}

function finishWithLogAsItIs(root: string, outside: Outside): boolean {
  const git = (...args: string[]) => outside.run("git", inBrain(root, ...args));
  if (git("diff", "--name-only", "--diff-filter=U").out.trim() !== LOG_FILE) return false;
  return git("checkout", "--ours", "--", LOG_FILE).ok && git("add", "--", LOG_FILE).ok && git("commit", "-q", "--no-edit", "--allow-empty", "--cleanup=strip").ok;
}

export function takeBack(root: string, commit: string, outside: Outside): boolean {
  const done = outside.run("git", inBrain(root, "revert", "--no-edit", commit));
  if (done.ok || finishWithLogAsItIs(root, outside)) return true;
  outside.log(`git revert ${commit} failed\n${done.out}`);
  outside.run("git", inBrain(root, "revert", "--abort"));
  return false;
}
