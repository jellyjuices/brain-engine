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
  [key: string]: unknown;
}

const LOOK_PATH = "me/look.json";

export function readLook(root = brainHome()): Look | null {
  const file = join(root, LOOK_PATH);
  if (!existsSync(file)) return null;
  const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
  return checkLook(raw);
}

export function checkLook(value: unknown): Look {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("The look must be a JSON object.");
  }
  const obj = value as Record<string, unknown>;

  if (obj.version === undefined) {
    throw new Error("Missing \"version\".");
  }
  if (obj.version !== 1) {
    throw new Error("\"version\" must be 1.");
  }

  const brand = obj.brand;
  if (brand !== undefined) {
    if (brand === null || typeof brand !== "object" || Array.isArray(brand)) {
      throw new Error("\"brand\" must be an object.");
    }
    const b = brand as Record<string, unknown>;
    if (b.name !== undefined) {
      if (typeof b.name !== "string") {
        throw new Error("\"brand.name\" must be text.");
      }
      if (b.name.length < 1 || b.name.length > 12) {
        throw new Error("\"brand.name\" must be 1 to 12 characters.");
      }
    }
    if (b.glyph !== undefined) {
      if (!["lobes", "letter", "dot"].includes(b.glyph as string)) {
        throw new Error("\"brand.glyph\" must be lobes, letter or dot.");
      }
    }
    if (b.lookName !== undefined) {
      if (typeof b.lookName !== "string") {
        throw new Error("\"brand.lookName\" must be text.");
      }
      if (b.lookName.length > 40) {
        throw new Error("\"brand.lookName\" must be 40 characters at most.");
      }
    }
  }

  const palette = obj.palette;
  if (palette !== undefined) {
    if (palette === null || typeof palette !== "object" || Array.isArray(palette)) {
      throw new Error("\"palette\" must be an object.");
    }
    const p = palette as Record<string, unknown>;
    const accent = p.accent;
    if (accent !== undefined) {
      if (accent === null || typeof accent !== "object" || Array.isArray(accent)) {
        throw new Error("\"palette.accent\" must be an object.");
      }
      const a = accent as Record<string, unknown>;
      if (a.hue === undefined) {
        throw new Error("Missing \"palette.accent.hue\".");
      }
      if (typeof a.hue !== "number" || a.hue < 0 || a.hue > 360) {
        throw new Error("\"palette.accent.hue\" must be a number from 0 to 360.");
      }
      if (a.chroma === undefined) {
        throw new Error("Missing \"palette.accent.chroma\".");
      }
      if (typeof a.chroma !== "number" || a.chroma < 0.3 || a.chroma > 1.6) {
        throw new Error("\"palette.accent.chroma\" must be 0.3 to 1.6.");
      }
    }
    if (p.neutralHue !== undefined) {
      if (typeof p.neutralHue !== "number" || p.neutralHue < 0 || p.neutralHue > 360) {
        throw new Error("\"palette.neutralHue\" must be a number from 0 to 360.");
      }
    }
  }

  const radius = obj.radius;
  if (radius !== undefined) {
    if (radius === null || typeof radius !== "object" || Array.isArray(radius)) {
      throw new Error("\"radius\" must be an object.");
    }
    const r = radius as Record<string, unknown>;
    if (r.step === undefined) {
      throw new Error("Missing \"radius.step\".");
    }
    if (typeof r.step !== "number" || !Number.isInteger(r.step) || r.step < 0 || r.step > 5) {
      throw new Error("\"radius.step\" must be an integer from 0 to 5.");
    }
  }

  const shape = obj.shape;
  if (shape !== undefined) {
    if (shape === null || typeof shape !== "object" || Array.isArray(shape)) {
      throw new Error("\"shape\" must be an object.");
    }
    const s = shape as Record<string, unknown>;
    if (s.softness !== undefined) {
      if (typeof s.softness !== "number" || !Number.isInteger(s.softness) || s.softness < 0 || s.softness > 10) {
        throw new Error("\"shape.softness\" must be an integer from 0 to 10.");
      }
    }
    if (s.set !== undefined) {
      if (!["today", "polygons", "stars", "counted"].includes(s.set as string)) {
        throw new Error("\"shape.set\" must be today, polygons, stars or counted.");
      }
    }
  }

  const type = obj.type;
  if (type !== undefined) {
    if (type === null || typeof type !== "object" || Array.isArray(type)) {
      throw new Error("\"type\" must be an object.");
    }
    const t = type as Record<string, unknown>;
    if (t.display !== undefined) {
      if (typeof t.display !== "string") {
        throw new Error("\"type.display\" must be text.");
      }
      if (t.display.length > 40) {
        throw new Error("\"type.display\" must be 40 characters at most.");
      }
    }
  }

  if (obj.mode !== undefined) {
    if (!["light", "dark", "system"].includes(obj.mode as string)) {
      throw new Error("\"mode\" must be light, dark or system.");
    }
  }

  return obj as Look;
}

export function writeLook(root: string, look: Look): void {
  const path = join(root, LOOK_PATH);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(look, null, 2) + "\n", "utf8");
}
