const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g;
const WORDS = /\[([^\]]*)\]\([^)]*\)/g;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function normalizePath(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

function dirname(path: string): string {
  return path.slice(0, Math.max(0, path.lastIndexOf("/")));
}

function decoded(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

export function resolveLink(from: string, target: string): string | null {
  if (SCHEME.test(target) || target.startsWith("#") || target.startsWith("//")) return null;
  const path = decoded(target.split("#")[0]!);
  if (!path) return null;
  return normalizePath(path.startsWith("/") ? path.slice(1) : `${dirname(from)}/${path}`);
}

export function linkWords(text: string): string {
  return text.replace(WORDS, "$1");
}

export function extractLinks(path: string, body: string): string[] {
  return [...body.matchAll(LINK)].flatMap((m) => resolveLink(path, m[1]!) || []);
}
