import { Fragment, type ReactNode } from "react";
import { Mention } from "@/components/mention/mention.tsx";
import { ShortLink } from "@/components/link-text/short-link.tsx";
import styles from "./markdown.module.css";
import type { InlineToken } from "@/lib/notes/markdown.ts";

function isBareLink(tok: InlineToken & { t: "link" }) {
  const only = tok.children[0];
  return tok.external && tok.children.length === 1 && only?.t === "text" && only.text === tok.href;
}

function linkNode(tok: InlineToken & { t: "link" }, children: ReactNode) {
  if (!tok.href) return <span>{children}</span>;
  if (tok.person) return <Mention name={children} href={tok.href} />;
  if (isBareLink(tok)) return <ShortLink href={tok.href} />;
  const external = tok.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <a href={tok.href} className={tok.note ? styles.mdNoteLink : undefined} {...external}>
      {children}
    </a>
  );
}

export function InlineText({ tokens }: { tokens: InlineToken[] }) {
  return tokens.map((tok, i) => {
    if (tok.t === "text") return tok.text;
    if (tok.t === "code") return <code key={i}>{tok.text}</code>;
    const children = <InlineText tokens={tok.children} />;
    if (tok.t === "link") return <Fragment key={i}>{linkNode(tok, children)}</Fragment>;
    const Tag = tok.t;
    return <Tag key={i}>{children}</Tag>;
  });
}
