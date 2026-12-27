import { useEffect, useRef, type ReactNode } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import styles from "./link-page.module.css";

export interface LinkPageProps {
  view: string;
  title: string;
  sub?: string;
  onBack?: () => void;
  children: ReactNode;
}

export function LinkPage({ view, title, sub, onBack, children }: LinkPageProps) {
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!page.current?.contains(document.activeElement))
      page.current?.focus({ preventScroll: true });
  }, [view]);

  return (
    <main ref={page} tabIndex={-1} className={styles.screen} aria-label={title}>
      <div className={styles.page}>
        <PageHeader title={title} sub={sub} onBack={onBack} />
        {children}
      </div>
    </main>
  );
}
