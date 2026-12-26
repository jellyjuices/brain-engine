import type { ReactNode } from "react";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { IntakeHeading } from "./intake-heading.tsx";
import styles from "./intake.module.css";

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
  return (
    <>
      <div className={styles.body}>
        <IntakeHeading text={title} />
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
