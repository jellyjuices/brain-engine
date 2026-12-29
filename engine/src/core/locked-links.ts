import { createHmac } from "node:crypto";
import { posix } from "node:path";
import { resolveLink } from "../../shared/links/index.ts";
import { escapeRegex } from "../../shared/regex/index.ts";
import { HttpError } from "../interface/server-auth.ts";

const LABEL = "Locked note";
const LINK = /\[((?:[^[\]]|\[[^\]]*\])*)\]\(([^)]*)\)/g;
const WIKI = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
const TOKEN = /\[[^\]]*\]\(locked:([0-9a-f]{16})\)|locked:([0-9a-f]{16})/g;
const BARE_TOKEN = /(?<!\]\()locked:[0-9a-f]{16}/;

interface Original {
  text: string;
  label?: string;
  to?: string;
  anchor?: string;
}

export interface LockedLinks {
  hide(path: string, text: string): string;
  names(text: string): boolean;
  restore(path: string, text: string): string;
}

const keyOf = (text: string) => text.normalize("NFC").toLowerCase();
const nameOf = (path: string) => posix.basename(path, ".md");
const targetOf = (inside: string) => inside.trim().replace(/^<([^>]*)>.*$/, "$1").split(/\s+["']/)[0]!;

export function lockedLinks(hidden: ReadonlyMap<string, string>, secret: string, readAgain: (hide: LockedLinks["hide"]) => void): LockedLinks {
  const paths = new Map([...hidden.keys()].map((path) => [keyOf(path), path]));
  const names = new Set([...hidden].flatMap(([path, title]) => [path, path.replace(/\.md$/, ""), nameOf(path), title].map(keyOf)));
  const bare = new RegExp(`(?:\\.\\.?/)*(?:${[...hidden.keys()].sort((a, b) => b.length - a.length).map(escapeRegex).join("|")})`, "giu");
  const originals = new Map<string, Original>();

  function keep(original: Original): string {
    const id = createHmac("sha256", secret).update(`${original.text}\n${original.to ?? ""}`).digest("hex").slice(0, 16);
    originals.set(id, original);
    return `locked:${id}`;
  }

  function hiddenTarget(from: string, target: string): string | undefined {
    const found = [resolveLink(from, target), resolveLink("", target)].map((path) => path && paths.get(keyOf(path)));
    return found.find((path) => !!path) || (from.includes("/") ? undefined : sameName(target));
  }

  function sameName(target: string): string | undefined {
    const name = keyOf(posix.basename(target.split("#")[0]!));
    return [...paths].find(([key]) => posix.basename(key) === name)?.[1];
  }

  function hide(from: string, text: string): string {
    if (!hidden.size) return text;
    return text
      .replace(LINK, (all, label: string, inside: string) => {
        const target = targetOf(inside);
        const to = hiddenTarget(from, target);
        if (!to) return all;
        const at = target.indexOf("#");
        return `[${LABEL}](${keep({ text: all, label, to, ...(at > 0 && { anchor: target.slice(at) }) })})`;
      })
      .replace(WIKI, (all, name: string) => (names.has(keyOf(name.trim())) ? `[${LABEL}](${keep({ text: all, label: name })})` : all))
      .replace(bare, (all) => keep({ text: all }));
  }

  function originalOf(id: string): Original {
    if (!originals.has(id)) readAgain(hide);
    const original = originals.get(id);
    if (!original) throw new HttpError(409, "A link in this text changed since you read it. Read it again.");
    return original;
  }

  function linkFrom(path: string, { text, label, to, anchor = "" }: Original): string {
    const isMoved = to !== undefined && path.endsWith(".md") && hiddenTarget(path, targetOf(text.slice(text.lastIndexOf("](") + 2, -1))) !== to;
    return isMoved ? `[${label}](${posix.relative(posix.dirname(path), to)}${anchor})` : text;
  }

  function restore(path: string, text: string): string {
    return text.replace(TOKEN, (all, link: string | undefined, plain: string | undefined) => {
      const id = (link ?? plain)!;
      const original = originalOf(id);
      return original.label === undefined ? all.replace(`locked:${id}`, () => original.text) : linkFrom(path, original);
    });
  }

  return { hide, names: (text) => BARE_TOKEN.test(hide("", text)), restore };
}
