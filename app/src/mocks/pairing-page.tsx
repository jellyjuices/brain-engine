import { useEffect, useRef, type ReactNode } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import type { PairingView } from "./use-pairing-flow.ts";
import styles from "./pairing-page.module.css";

export interface PairingPageProps {
  view: PairingView;
  title: string;
  onBack?: () => void;
  children: ReactNode;
}

export function PairingPage({ view, title, onBack, children }: PairingPageProps) {
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!page.current?.contains(document.activeElement))
      page.current?.focus({ preventScroll: true });
  }, [view]);

  return (
    <main ref={page} tabIndex={-1} className={styles.screen} aria-label={title}>
      <div className={styles.page}>
        <PageHeader title={title} onBack={onBack} />
        {children}
      </div>
    </main>
  );
}
