import { referenceText } from "@/lib/notes/insert.ts";
import type { StoredNote } from "@/lib/notes/model.ts";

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

export function namesAsLinks(text: string, from: string, names: string[], notes: StoredNote[]) {
  const longestFirst = [...new Set(names)].sort((a, b) => b.length - a.length);
  let out = text;
  for (const name of longestFirst) {
    const target = notes.find((n) => n.title === name);
    if (target) out = out.replaceAll(`@${name}`, referenceText(from, target).text);
  }
  return out;
}
