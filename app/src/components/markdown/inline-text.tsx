import { Mention } from "@/components/mention/mention.tsx";
import { ShortLink } from "@/components/link-text/short-link.tsx";
import styles from "./markdown.module.css";
import type { InlineToken } from "@/lib/notes/markdown.ts";

export function InlineText({ tokens }: { tokens: InlineToken[] }) {
  return tokens.map((tok, i) => {
    if (tok.t === "text") return tok.text;
    if (tok.t === "code") return <code key={i}>{tok.text}</code>;
    const children = <InlineText tokens={tok.children} />;
    if (tok.t !== "link") {
      const Tag = tok.t;
      return <Tag key={i}>{children}</Tag>;
    }
    if (!tok.href) return <span key={i}>{children}</span>;
    if (tok.person) return <Mention key={i} name={children} href={tok.href} />;
    const only = tok.children[0];
    if (tok.external && tok.children.length === 1 && only?.t === "text" && only.text === tok.href)
      return <ShortLink key={i} href={tok.href} />;
    return (
      <a
        key={i}
        href={tok.href}
        className={tok.note ? styles.mdNoteLink : undefined}
        target={tok.external ? "_blank" : undefined}
        rel={tok.external ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  });
}
