import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import type { Meta } from "../core/notes.ts";
import { writeAtomic } from "../core/files.ts";

export const SETTINGS_PATH = ".brain/settings.json";
export const OLD_SETTINGS_PATH = "me/settings.yaml";

const isMeta = (data: unknown): data is Meta => !!data && typeof data === "object" && !Array.isArray(data);

function readJson(root: string): Meta {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(join(root, SETTINGS_PATH), "utf8"));
  } catch {}
  if (!isMeta(data)) throw new Error(`${SETTINGS_PATH} is not valid JSON. Fix it by hand, then try again.`);
  return data;
}

export function readOldSettings(root: string): Meta {
  const data: unknown = YAML.parse(readFileSync(join(root, OLD_SETTINGS_PATH), "utf8")) ?? {};
  if (!isMeta(data)) throw new Error(`${OLD_SETTINGS_PATH} does not hold a list of settings.`);
  return data;
}

export function readSettings(root: string): Meta {
  if (existsSync(join(root, SETTINGS_PATH))) return readJson(root);
  return existsSync(join(root, OLD_SETTINGS_PATH)) ? readOldSettings(root) : {};
}

export function writeSettings(root: string, meta: Meta): void {
  writeAtomic(join(root, SETTINGS_PATH), `${JSON.stringify(meta, null, 2)}\n`);
}
