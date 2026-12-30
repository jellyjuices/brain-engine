import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  ALL_WEIGHTS,
  emptyUsage,
  scanSource,
  weightsByIcon,
  type Weight,
} from "./phosphor-usage.ts";

type Drawing = { type: string | symbol; props: { children?: Drawing | Drawing[] } };

const appDir = fileURLToPath(new URL("..", import.meta.url));
const outDir = join(appDir, "src/components/icons/phosphor");
const defsDir = join(appDir, "../node_modules/@phosphor-icons/react/dist/defs");
const SCANNED = ["src", "test", "preview", ".storybook"];
const SOURCE_FILE = /\.tsx?$/;
const FRAGMENT = Symbol.for("react.fragment");

function sourceFiles(): string[] {
  return SCANNED.map((name) => join(appDir, name))
    .filter((dir) => existsSync(dir))
    .flatMap((dir) =>
      readdirSync(dir, { recursive: true, encoding: "utf8" }).map((name) => join(dir, name)),
    )
    .filter((file) => SOURCE_FILE.test(file) && !file.startsWith(outDir));
}

function kidsOf(drawing: Drawing): Drawing[] {
  const { children } = drawing.props;
  if (children === undefined) return [];
  return Array.isArray(children) ? children : [children];
}

function usesFragment(drawing: Drawing): boolean {
  return drawing.type === FRAGMENT || kidsOf(drawing).some(usesFragment);
}

function code(drawing: Drawing): string {
  const { children: _children, ...props } = drawing.props;
  const type = drawing.type === FRAGMENT ? "Fragment" : JSON.stringify(drawing.type);
  const held = Object.keys(props).length ? JSON.stringify(props) : "null";
  const args = [type, held, ...kidsOf(drawing).map(code)];
  return `/* @__PURE__ */ createElement(${args.join(", ")})`;
}

async function iconModule(name: string, weights: Weight[]): Promise<string> {
  const defs = join(defsDir, `${name.replace(/Icon$/, "")}.es.js`);
  if (!existsSync(defs)) throw new Error(`phosphor icons: no Phosphor icon named ${name}`);
  const all: Map<Weight, Drawing> = (await import(pathToFileURL(defs).href)).default;
  const kept = weights.flatMap((weight) => {
    const drawing = all.get(weight);
    return drawing ? [[weight, drawing] as const] : [];
  });
  const react = kept.some(([, drawing]) => usesFragment(drawing))
    ? "createElement, Fragment"
    : "createElement";
  const rows = kept.map(([weight, drawing]) => `  ["${weight}", ${code(drawing)}],`);
  return [
    `import { ${react} } from "react";`,
    `import { makeIcon } from "@/components/icon/make-icon.ts";`,
    "",
    `export const ${name} = /* @__PURE__ */ makeIcon("${name}", [`,
    ...rows,
    "]);",
    "",
  ].join("\n");
}

function writeIfChanged(file: string, text: string): void {
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
}

function barrel(names: string[]): string {
  return [
    ...names.map((name) => `export { ${name} } from "./${name}.ts";`),
    `export type { Icon, IconProps, IconWeight } from "@phosphor-icons/react";`,
    "",
  ].join("\n");
}

function drawnWeights(): Map<string, Weight[]> {
  const usage = emptyUsage();
  for (const file of sourceFiles()) scanSource(file, readFileSync(file, "utf8"), usage);
  return weightsByIcon(usage);
}

function removeStale(names: string[]): void {
  const wanted = new Set([...names.map((name) => `${name}.ts`), "index.ts"]);
  const stale = readdirSync(outDir).filter((file) => !wanted.has(file));
  for (const file of stale) rmSync(join(outDir, file));
}

async function main(): Promise<void> {
  const byIcon = drawnWeights();
  const names = [...byIcon.keys()];
  mkdirSync(outDir, { recursive: true });
  removeStale(names);
  for (const [name, weights] of byIcon) {
    writeIfChanged(join(outDir, `${name}.ts`), await iconModule(name, weights));
  }
  writeIfChanged(join(outDir, "index.ts"), barrel(names));
  const kept = [...byIcon.values()].reduce((sum, weights) => sum + weights.length, 0);
  const all = names.length * ALL_WEIGHTS.length;
  console.log(`phosphor icons: ${names.length} icons, ${kept} of ${all} weights kept`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
