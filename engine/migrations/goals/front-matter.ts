import { isDeepStrictEqual } from "node:util";
import { parse, type Meta, type Note } from "../../src/core/notes.ts";

export type Fields = Record<string, string | undefined>;

const CLOSING = "\n---";
const COMMENT = /:\s*(?:"[^"]*"|'[^']*'|[^"'\s].*?|)\s+(#.*)$/;

function withField(lines: string[], key: string, value: string | undefined): string[] {
  const fresh = value === undefined ? undefined : `${key}: ${value}`;
  const at = lines.findIndex((line) => new RegExp(`^(["']?)${key}\\1\\s*:(\\s|$)`).test(line));
  if (at === -1) return fresh ? [...lines, fresh] : lines;
  const kept = [fresh, lines[at]?.match(COMMENT)?.[1]].filter(Boolean).join(" ");
  return [...lines.slice(0, at), ...(kept ? [kept] : []), ...lines.slice(at + 1)];
}

const withFields = (meta: Meta, fields: Fields): Meta => Object.fromEntries(Object.entries({ ...meta, ...fields }).filter(([, value]) => value !== undefined));

export function editedText(raw: string, note: Note, fields: Fields, body: string): string | undefined {
  const plain = raw.replace(/\r\n/g, "\n");
  const end = plain.indexOf(CLOSING, 4);
  const front = Object.entries(fields).reduce((lines, [key, value]) => withField(lines, key, value), plain.slice(4, end).split("\n"));
  const between = plain.slice(end, plain.length - note.body.length);
  const next = `---\n${front.join("\n")}${between}${body}`;
  const read = parse(next);
  if (read.error || !isDeepStrictEqual(read.meta, withFields(note.meta, fields))) return undefined;
  return raw === plain ? next : next.replace(/\n/g, "\r\n");
}
