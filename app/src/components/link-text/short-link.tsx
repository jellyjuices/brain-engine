import styles from "./link-text.module.css";
import { shortUrl } from "@/lib/notes/short-url.ts";

export function ShortLink({ href, inert }: { href: string; inert?: boolean }) {
  if (inert)
    return (
      <span className={styles.link} title={href}>
        {shortUrl(href)}
      </span>
    );
  return (
    <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer" title={href}>
      {shortUrl(href)}
    </a>
  );
}
