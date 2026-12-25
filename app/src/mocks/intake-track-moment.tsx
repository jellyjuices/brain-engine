import { useEffect, useRef, type ReactNode } from "react";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import styles from "./intake-track-room.module.css";

export function IntakeMoment({
  title,
  line,
  again,
  children,
}: {
  title: string;
  line?: string;
  again?: { label: string; question: string };
  children?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <>
      <div className={styles.body}>
        <h1 ref={heading} tabIndex={-1} className={styles.question}>
          {title}
        </h1>
        {line && <p className={styles.line}>{line}</p>}
        {again && (
          <section>
            <SectionHeader size="sm" title={again.label} />
            <p className={styles.again}>{again.question}</p>
          </section>
        )}
      </div>
      {children && (
        <footer className={styles.dock}>
          <SheetActions inline>{children}</SheetActions>
        </footer>
      )}
    </>
  );
}
