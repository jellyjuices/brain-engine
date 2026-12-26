import { referenceText } from "./insert.ts";
import { picker } from "./live-marks.ts";
import type { StoredNote } from "./model.ts";

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export function linksAsNames(body: string, from: string, notes: StoredNote[]) {
  const names: string[] = [];
  const text = body.replace(LINK, (whole, title: string) => {
    const target = notes.find((n) => n.title === title);
    if (!target || referenceText(from, target).text !== whole) return whole;
    names.push(title);
    return `@${title}`;
  });
  return { text, names };
}

export function namesTyped(text: string, notes: StoredNote[]) {
  return notes.map((n) => n.title).filter((title) => title && text.includes(`@${title}`));
}

export function namesAsLinks(text: string, from: string, names: string[], notes: StoredNote[]) {
  const known = picker({ names, tags: [] });
  if (!known) return text;
  return text.replace(new RegExp(known.source, "gu"), (whole) => {
    const title = whole.slice(1);
    const target = notes.find((n) => n.title === title);
    return target ? referenceText(from, target).text : whole;
  });
}
