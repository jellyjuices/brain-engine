function normalizePath(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

function dirname(path: string) {
  return path.slice(0, Math.max(0, path.lastIndexOf("/")));
}

export function resolveLink(from: string, target: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#") || target.startsWith("//"))
    return null;
  let t = target.split("#")[0]!;
  try {
    t = decodeURI(t);
  } catch {}
  if (!t) return null;
  return normalizePath(t.startsWith("/") ? t.slice(1) : `${dirname(from)}/${t}`);
}

const LINK_RE = /\[[^\]]*\]\(([^)\s]+)\)/g;
const LINK_WORDS = /\[([^\]]*)\]\([^)]*\)/g;

export const linkWords = (text: string): string => text.replace(LINK_WORDS, "$1");

export function extractLinks(path: string, body: string): string[] {
  const out: string[] = [];
  for (const m of body.matchAll(LINK_RE)) {
    const r = resolveLink(path, m[1]!);
    if (r) out.push(r);
  }
  return out;
}
