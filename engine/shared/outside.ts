export interface OutsideLink {
  tool: string;
  title: string;
  url: string;
}

export const NOT_READ = "Not read";

export const OUTSIDE_HOSTS: Record<string, string> = {
  "figma.com": "figma",
  "slack.com": "slack",
  "meet.google.com": "meet",
  "calendar.google.com": "calendar",
};

function matchHost(url: string): string | undefined {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    for (const [known, tool] of Object.entries(OUTSIDE_HOSTS)) {
      if (host === known || host.endsWith("." + known)) {
        return tool;
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function stripTrailingPunct(url: string): string {
  let result = url;
  while (result.length > 0 && /[.,)]$/.test(result)) {
    result = result.slice(0, -1);
  }
  return result;
}

export function outsideLinks(text: string): OutsideLink[] {
  const results: OutsideLink[] = [];
  const seen = new Set<string>();

  const mdLinkRe = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let mdMatch: RegExpExecArray | null;

  while ((mdMatch = mdLinkRe.exec(text)) !== null) {
    const [, title = "", url = ""] = mdMatch;
    const tool = matchHost(url);
    if (tool && !seen.has(url)) {
      seen.add(url);
      results.push({ tool, title, url });
    }
  }

  const bareLinkRe = /(?:^|[^<\[])(https?:\/\/[^\s,)\]]+)/g;
  let bareMatch: RegExpExecArray | null;

  while ((bareMatch = bareLinkRe.exec(text)) !== null) {
    const url = stripTrailingPunct(bareMatch[1] ?? "");
    const tool = matchHost(url);
    if (tool && !seen.has(url)) {
      seen.add(url);
      const host = new URL(url).hostname.replace(/^www\./, "");
      results.push({ tool, title: host, url });
    }
  }

  return results;
}
