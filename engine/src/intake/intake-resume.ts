import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { aiView, isHiddenPath } from "../core/ai-view.ts";
import { STAGE_FILES, stageLines } from "./stage-files.ts";
import { SELF_STAGES } from "./stages.ts";

export interface LastQuestion {
  text: string;
  lens?: string;
}

const RAW_DIR = "sources/intake";
const MODULES: Record<number, string[]> = { 5: ["Modern life"], 7: ["Body"], 9: ["Identity", "LGBTQ+"] };
const LAST = SELF_STAGES.length - 1;

export function rawTalks(root: string): string[] {
  const dir = join(root, RAW_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => readFileSync(join(dir, f), "utf8"));
}

export function lastQuestion(root: string): LastQuestion | undefined {
  for (const talk of rawTalks(root).reverse()) {
    const found = lastIn(talk);
    if (found) return found;
  }
  return undefined;
}

const lensIn = (block: string) => block.split("\n")[0].split("·")[1]?.trim();

const isHiddenBlock = (block: string) => isHiddenPath(`me/${lensIn(block)}.md`) || !!aiView()?.holdsWord(block);

function lastIn(text: string): LastQuestion | undefined {
  const blocks = text.split(/^## /m).slice(1).reverse();
  for (const block of blocks) {
    const q = block.match(/^\*\*Q:\*\* (.+)$/m)?.[1].trim();
    if (q && !isHiddenBlock(block)) return { text: q, lens: lensIn(block) };
  }
  return undefined;
}

export function validStages(): string {
  return `Use a stage number from 0 to ${LAST}.`;
}

export function stageText(root: string, n: number): string {
  const lines = stageLines(root, "self");
  if (!lines) throw new Error(`No stages file at ${STAGE_FILES.self} in the brain.`);
  const row = lines.find((l) => l.startsWith(`| ${n} |`));
  if (!row) throw new Error(`Stage ${n} is not in ${STAGE_FILES.self}. ${validStages()}`);
  const modules = (MODULES[n] ?? []).flatMap((name) => lines.filter((l) => l.startsWith(`- **${name}`)));
  return [row, ...modules].join("\n");
}
