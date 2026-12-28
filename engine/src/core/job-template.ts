import { escapeRegex } from "../../shared/regex/index.ts";

const WORD = /__([A-Z]+(?:_[A-Z]+)*)__/g;
const COMMENT = /<!--.*?-->/gs;

export type JobValues = Record<string, string>;

const withoutComments = (text: string) => text.replace(COMMENT, "");

export const isSameJob = (one: string, other: string) => withoutComments(one) === withoutComments(other);

export function fillJob(template: string, values: JobValues): string {
  const missing = [...withoutComments(template).matchAll(WORD)].map(([, name]) => name).filter((name) => !values[name]);
  if (missing.length) throw new Error(`No value for ${[...new Set(missing)].join(", ")}`);
  return template.replace(WORD, (word, name: string) => values[name] ?? word);
}

export function valuesIn(template: string, filled: string): JobValues | undefined {
  const seen = new Set<string>();
  const wordPattern = (name: string) => (seen.has(name) ? `\\k<${name}>` : (seen.add(name), `(?<${name}>[^<]+?)`));
  const parts = withoutComments(template).split(WORD);
  const pattern = parts.map((part, i) => (i % 2 ? wordPattern(part) : escapeRegex(part))).join("");
  const match = withoutComments(filled).match(new RegExp(`^${pattern}$`));
  return match ? (match.groups ?? {}) : undefined;
}
