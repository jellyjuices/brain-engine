const PATH_CHARS = 6;

export const URL_RE = /https?:\/\/[^\s)`,;]+/g;

export function trimUrl(url: string): string {
  return url.replace(/[.,;)]+$/, "");
}

export function unwrapUrls(text: string): string {
  return text.replace(/\((https?:\/\/[^\s()]+)\)/g, "$1");
}

export function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const path = `${u.pathname}${u.search}`.replace(/^\/$/, "");
    if (!path) return host;
    return path.length > PATH_CHARS + 1
      ? `${host}${path.slice(0, PATH_CHARS + 1)}…`
      : `${host}${path}`;
  } catch {
    return url;
  }
}
