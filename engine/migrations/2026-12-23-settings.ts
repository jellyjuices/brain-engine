import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { writeAtomic } from "../src/core/files.ts";
import { changeFiles } from "../src/core/log.ts";
import { NEVER_PATH } from "../src/intake/never-subjects.ts";
import { OLD_SETTINGS_PATH, readOldSettings, readSettings, SETTINGS_PATH, writeSettings } from "../src/intake/settings.ts";
import { sayResult } from "./report.ts";

const IGNORE = ".gitignore";
const KEEP_IN_GIT = [`!${SETTINGS_PATH}`, `!${NEVER_PATH}`];
const AGENT_FILES = [
  ".claude/rules/lenses.md",
  ".claude/skills/intake/SKILL.md",
  ".claude/skills/intake/stages.md",
  ".claude/skills/intake/stages-work.md",
];

export interface SettingsChange {
  path: string;
  what: string;
}

export interface SettingsResult {
  changes: SettingsChange[];
  kept: SettingsChange[];
  wrote: boolean;
}

interface Edit extends SettingsChange {
  paths: string[];
  apply: () => void;
}

function ignoreEdit(root: string): Edit | undefined {
  const full = join(root, IGNORE);
  if (!existsSync(full)) return;
  const text = readFileSync(full, "utf8");
  const lines = text.split("\n").map((line) => line.trim());
  const missing = KEEP_IN_GIT.filter((line) => !lines.includes(line));
  if (!missing.length) return;
  const next = `${text}${text && !text.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n`;
  return { path: IGNORE, what: `gets ${missing.join(" and ")}, so the history keeps those files`, paths: [IGNORE], apply: () => writeAtomic(full, next) };
}

function settingsEdit(root: string): Edit | SettingsChange | undefined {
  const old = join(root, OLD_SETTINGS_PATH);
  if (!existsSync(old)) return;
  const both = existsSync(join(root, SETTINGS_PATH));
  try {
    const meta = { ...readOldSettings(root), ...(both && readSettings(root)) };
    return {
      path: OLD_SETTINGS_PATH,
      what: both ? `goes, and ${SETTINGS_PATH} gets what it did not have` : `moves to ${SETTINGS_PATH}`,
      paths: [SETTINGS_PATH, OLD_SETTINGS_PATH],
      apply: () => {
        writeSettings(root, meta);
        unlinkSync(old);
      },
    };
  } catch (err) {
    return { path: OLD_SETTINGS_PATH, what: `stays. ${(err as Error).message.split("\n")[0]}` };
  }
}

function guideEdits(root: string): Edit[] {
  return AGENT_FILES.flatMap((path) => {
    const full = join(root, path);
    const text = existsSync(full) ? readFileSync(full, "utf8") : "";
    if (!text.includes(OLD_SETTINGS_PATH)) return [];
    return { path, what: `names ${SETTINGS_PATH}`, paths: [path], apply: () => writeAtomic(full, text.replaceAll(OLD_SETTINGS_PATH, SETTINGS_PATH)) };
  });
}

export function migrateSettings(root: string, opts: { write?: boolean } = {}): SettingsResult {
  const found = [ignoreEdit(root), settingsEdit(root), ...guideEdits(root)].filter((x): x is Edit | SettingsChange => !!x);
  const edits = found.filter((x): x is Edit => "apply" in x);
  const changes = edits.map(({ path, what }) => ({ path, what }));
  const kept = found.filter((x) => !("apply" in x));
  if (!opts.write || !edits.length) return { changes, kept, wrote: false };
  changeFiles(root, edits.flatMap((edit) => edit.paths), "migrate settings", () => {
    for (const edit of edits) edit.apply();
  });
  return { changes, kept, wrote: true };
}

export function runSettings(root: string, write: boolean, say: (s: string) => void): number {
  const result = migrateSettings(root, { write });
  if (!result.changes.length && !result.kept.length) say("The settings are in the hidden folder already. Nothing to change.");
  sayResult(result, write, say);
  return 0;
}
