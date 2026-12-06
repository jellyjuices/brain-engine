import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { brainHome } from "./home.ts";

export interface Look {
  version: 1;
  brand?: { name?: string; glyph?: "lobes" | "letter" | "dot"; lookName?: string };
  palette?: { accent?: { hue: number; chroma: number }; neutralHue?: number };
  radius?: { step?: number };
  shape?: { softness?: number; set?: "today" | "polygons" | "stars" | "counted" };
  type?: { display?: string };
  mode?: "light" | "dark" | "system";
}

const LOOK_PATH = "me/look.json";

type Rule = (value: unknown) => boolean;

const range =
  (min: number, max: number, whole = false): Rule =>
  (v) =>
    typeof v === "number" && v >= min && v <= max && (!whole || Number.isInteger(v));
const oneOf =
  (...options: string[]): Rule =>
  (v) =>
    typeof v === "string" && options.includes(v);
const text =
  (min: number, max: number): Rule =>
  (v) =>
    typeof v === "string" && v.length >= min && v.length <= max;

const RULES: [string, Rule, string][] = [
  ["brand.name", text(1, 12), "1 to 12 characters"],
  ["brand.glyph", oneOf("lobes", "letter", "dot"), "lobes, letter or dot"],
  ["brand.lookName", text(0, 40), "text up to 40 characters"],
  ["palette.accent.hue", range(0, 360), "a number from 0 to 360"],
  ["palette.accent.chroma", range(0.3, 1.6), "a number from 0.3 to 1.6"],
  ["palette.neutralHue", range(0, 360), "a number from 0 to 360"],
  ["radius.step", range(0, 5, true), "a whole number from 0 to 5"],
  ["shape.softness", range(0, 10, true), "a whole number from 0 to 10"],
  ["shape.set", oneOf("today", "polygons", "stars", "counted"), "today, polygons, stars or counted"],
  ["type.display", text(0, 40), "text up to 40 characters"],
  ["mode", oneOf("light", "dark", "system"), "light, dark or system"],
];

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function at(value: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((part, key) => (isObject(part) ? part[key] : undefined), value);
}

export function checkLook(value: unknown): Look {
  if (!isObject(value)) throw new Error("The look must be a JSON object.");
  if (value.version !== 1) throw new Error('"version" must be 1.');
  const bad = RULES.find(([path, ok]) => at(value, path) !== undefined && !ok(at(value, path)));
  if (bad) throw new Error(`"${bad[0]}" must be ${bad[2]}.`);
  return value as unknown as Look;
}

export function readLook(root = brainHome()): Look | null {
  const file = join(root, LOOK_PATH);
  if (!existsSync(file)) return null;
  return checkLook(JSON.parse(readFileSync(file, "utf8")) as unknown);
}

export function writeLook(root: string, look: Look): void {
  const path = join(root, LOOK_PATH);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(look, null, 2)}\n`, "utf8");
}
