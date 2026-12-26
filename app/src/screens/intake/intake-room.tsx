import type { CSSProperties, ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useDarkPage } from "@/hooks/use-dark-page.ts";
import { copy } from "@/content/index.ts";
import styles from "./intake.module.css";

export function IntakeRoom({
  light = 0,
  turn = 0,
  top,
  onDone,
  children,
}: {
  light?: number;
  turn?: number;
  top?: string;
  onDone?: () => void;
  children: ReactNode;
}) {
  useDarkPage();
  return (
    <>
      <div className={styles.light} aria-hidden>
        <div className={styles.glow} style={{ "--light": light, "--turn": turn } as CSSProperties}>
          <div className={styles.flower} />
        </div>
      </div>
      <PageHeader
        kicker={copy.nav.intake}
        glow={false}
        action={
          onDone && (
            <Button size="sm" variant="secondary" onClick={onDone}>
              {copy.common.done}
            </Button>
          )
        }
      />
      {top && <p className={styles.top}>{top}</p>}
      {children}
    </>
  );
}
