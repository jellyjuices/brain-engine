import type { CSSProperties, ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useDarkPage } from "./intake-track-dark.ts";
import styles from "./intake-track-room.module.css";

export function IntakeRoom({
  light,
  turn,
  top,
  onDone,
  children,
}: {
  light: number;
  turn: number;
  top?: ReactNode;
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
      {top && <div className={styles.top}>{top}</div>}
      {children}
    </>
  );
}
