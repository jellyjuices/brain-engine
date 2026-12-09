import type { ReactNode } from "react";
import { ShortLink } from "./short-link.tsx";
import { URL_RE, unwrapUrls, trimUrl } from "@/lib/notes/short-url.ts";

export function LinkText({ text, inert }: { text: string; inert?: boolean }) {
  const plain = unwrapUrls(text);
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of plain.matchAll(URL_RE)) {
    const url = trimUrl(m[0]);
    out.push(plain.slice(last, m.index));
    out.push(<ShortLink key={m.index} href={url} inert={inert} />);
    last = m.index + url.length;
  }
  if (!out.length) return text;
  out.push(plain.slice(last));
  return out;
}
