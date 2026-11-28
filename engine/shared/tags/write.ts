import { SEP } from "../line/tokens.ts";
import { isTagWord, tagSlug, tagSpots, tagWord } from "./read.ts";
import { noteLines } from "./uses.ts";

const hasTag = (line: string, slug: string) => tagSpots(line).some((t) => t.slug === slug);

export function lineWithTag(line: string, typed: string): string {
  if (!isTagWord(typed)) throw new Error(`"${typed}" is not a tag. Use letters, numbers and dashes.`);
  if (hasTag(line, tagSlug(typed))) return line;
  const tag = `#${tagWord(typed)}`;
  const cut = /^\s*[-*] \[.\] /.test(line) ? line.indexOf(SEP) : -1;
  if (cut === -1) return `${line.replace(/\s+$/, "")} ${tag}`;
  return `${line.slice(0, cut).replace(/\s+$/, "")} ${tag}${line.slice(cut)}`;
}

export function lineWithoutTag(line: string, typed: string): string {
  const slug = tagSlug(typed);
  let out = line;
  for (const spot of tagSpots(line).filter((t) => t.slug === slug).reverse()) {
    const before = out.slice(0, spot.start).replace(/[ \t]+$/, "");
    const after = out.slice(spot.end);
    out = before && after && !/^\s/.test(after) ? `${before} ${after}` : `${before}${after}`;
  }
  return out === line ? line : out.replace(/[ \t]+$/, "");
}

const onlyTags = (line: string) => line.trim() !== "" && tagSpots(line).reduce((s, t) => s.replace(`#${t.word}`, ""), line).trim() === "";

export function bodyWithTag(body: string, typed: string): string {
  lineWithTag("", typed);
  const lines = noteLines(body);
  if (lines.some((l) => l.tags.some((t) => t.slug === tagSlug(typed)))) return body;
  const all = body.split("\n");
  const last = [...lines].reverse().find((l) => l.text.trim() !== "");
  if (last && onlyTags(last.text)) {
    all[last.at] = lineWithTag(last.text, typed);
    return all.join("\n");
  }
  return `${body.replace(/\s+$/, "")}\n\n#${tagWord(typed)}\n`;
}

export function bodyWithoutTag(body: string, typed: string): string {
  const all = body.split("\n");
  const gone = new Set<number>();
  for (const l of noteLines(body)) {
    const next = lineWithoutTag(l.text, typed);
    if (next === l.text) continue;
    if (onlyTags(l.text) && next.trim() === "") gone.add(l.at);
    else all[l.at] = next;
  }
  return all.filter((_, i) => !gone.has(i)).join("\n").replace(/\n{3,}/g, "\n\n").replace(/\n{2,}$/, "\n");
}
