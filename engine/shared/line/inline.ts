export interface InlineParts {
  due?: string;
  names: string[];
}

const LEADING = /^\s*(\d{4}-\d{2}-\d{2})(?![\d-])/;
const TRAILING = /(?<![\d-])(\d{4}-\d{2}-\d{2})\s*$/;
const MENTION = /(?<![\p{L}\p{N}_.])@(\p{L}[\p{L}\p{N}'’_-]*)/gu;

function realDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? undefined : value;
}

export function inlineParts(text: string): InlineParts {
  const due = realDate(LEADING.exec(text)?.[1]) ?? realDate(TRAILING.exec(text)?.[1]);
  const names = [...new Set([...text.matchAll(MENTION)].map((m) => m[1]!.replace(/[-_'’]+$/, "")))];
  return { ...(due && { due }), names };
}
