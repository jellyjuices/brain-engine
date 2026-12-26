import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { configDir, oldConfigDir } from "../core/home.ts";
import { aiOn } from "../core/privacy.ts";
import { writePrivate } from "../core/private-file.ts";
import { savedHelperConfig } from "./config.ts";
import { checkModel, HelperError } from "./runner.ts";

const MODEL_LINES = /^BRAIN_HELPER_(URL|MODEL)=/;
const SERVER_LINES = /^BRAIN_HELPER_(URL|MODEL|TOKEN|MODEL_[A-Z_]+)=/;

const shellQuoted = (value: string) => value.replace(/[^A-Za-z0-9_./:-]/gu, "\\$&");

const textOf = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : "");
const without = (text: string, lines: RegExp) => text.split("\n").filter((line) => !lines.test(line)).join("\n");

function dropFromOldFile(lines: RegExp): void {
  if (process.env.BRAIN_CONFIG || oldConfigDir() === configDir()) return;
  const file = join(oldConfigDir(), "env");
  const text = textOf(file);
  const kept = without(text, lines);
  if (kept !== text) writePrivate(file, kept);
}

function saveModel(url: string, model: string): void {
  const replaced = savedHelperConfig()?.url === url ? MODEL_LINES : SERVER_LINES;
  const file = join(configDir(), "env");
  const kept = without(textOf(file), replaced);
  const lineEnd = kept && !kept.endsWith("\n") ? "\n" : "";
  dropFromOldFile(replaced);
  writePrivate(file, `${kept}${lineEnd}BRAIN_HELPER_URL=${shellQuoted(url)}\nBRAIN_HELPER_MODEL=${shellQuoted(model)}\n`);
}

async function checkAndSave(url: string, model: string): Promise<void> {
  if (!aiOn()) throw new HelperError("aiOff");
  const set = savedHelperConfig();
  await checkModel({ url, model, ...(set?.url === url && set.token && { token: set.token }) });
  saveModel(url, model);
}

let lastLink: Promise<void> = Promise.resolve();

export function linkModel(url: string, model: string): Promise<void> {
  const link = lastLink.then(() => checkAndSave(url, model));
  lastLink = link.catch(() => undefined);
  return link;
}
