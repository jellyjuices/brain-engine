import { resolveLink } from "@shared/links/index.ts";
import { noteHref } from "./model.ts";

export type InlineToken =
  | { t: "text"; text: string }
  | { t: "code"; text: string }
  | { t: "strong" | "em"; children: InlineToken[] }
  | {
      t: "link";
      children: InlineToken[];
      href?: string;
      external?: boolean;
      note?: boolean;
      person?: boolean;
    };

function linkToken(children: InlineToken[], target: string, from: string): InlineToken {
  if (/^(https?:|mailto:|tel:)/i.test(target))
    return { t: "link", children, href: target, external: /^https?:/i.test(target) };
  const path = resolveLink(from, target);
  if (path && path.endsWith(".md"))
    return {
      t: "link",
      children,
      href: noteHref(path),
      note: true,
      person: path.startsWith("people/"),
    };
  return { t: "link", children };
}

function findBestMatch(rest: string): { kind: string; m: RegExpExecArray } | null {
  const PATTERNS: { kind: "code" | "link" | "bold" | "italic" | "url"; re: RegExp }[] = [
    { kind: "code", re: /`([^`]+)`/ },
    { kind: "link", re: /\[([^\]]+)\]\(([^)\s]+)\)/ },
    { kind: "url", re: /https?:\/\/[^\s)`,;]+/ },
    { kind: "bold", re: /\*\*(.+?)\*\*|__(.+?)__/ },
    {
      kind: "italic",
      re: /(?<![*\w])\*([^*\s][^*]*?)\*(?!\*)|(?<![\w_])_([^_\s][^_]*?)_(?![\w_])/,
    },
  ];

  let best: { kind: string; m: RegExpExecArray } | null = null;
  for (const p of PATTERNS) {
    const m = p.re.exec(rest);
    if (m && (!best || m.index < best.m.index)) best = { kind: p.kind, m };
  }
  return best;
}

function cleanUrl(url: string): string {
  return url.replace(/[.,;)]+$/, "");
}

function processText(out: InlineToken[], rest: string, index: number): void {
  if (index > 0) out.push({ t: "text", text: rest.slice(0, index) });
}

function processCode(out: InlineToken[], inner: string): void {
  out.push({ t: "code", text: inner });
}

function processLink(out: InlineToken[], inner: string, href: string, from: string): void {
  out.push(linkToken(inline(inner, from), href, from));
}

function processUrl(out: InlineToken[], url: string): void {
  const clean = cleanUrl(url);
  const trailing = url.slice(clean.length);
  out.push(linkToken([{ t: "text", text: clean }], clean, ""));
  if (trailing) {
    out.push({ t: "text", text: trailing });
  }
}

function processBoldOrItalic(
  out: InlineToken[],
  inner: string,
  isBold: boolean,
  from: string,
): void {
  out.push({ t: isBold ? "strong" : "em", children: inline(inner, from) });
}

export function inline(src: string, from: string): InlineToken[] {
  const out: InlineToken[] = [];
  let rest = src;
  while (rest) {
    const best = findBestMatch(rest);
    if (!best) {
      out.push({ t: "text", text: rest });
      break;
    }
    const { kind, m } = best;
    processText(out, rest, m.index);
    const inner = m[1] ?? m[2] ?? "";
    if (kind === "code") processCode(out, inner);
    else if (kind === "link") processLink(out, inner, m[2]!, from);
    else if (kind === "url") processUrl(out, m[0]);
    else processBoldOrItalic(out, inner, kind === "bold", from);
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}
