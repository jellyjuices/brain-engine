import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PairingDrawing, type PairingDrawingProps } from "./pairing-drawing.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import styles from "./pairing-page.module.css";

export interface PairingPageProps {
  size: "welcome" | "form" | "guide" | "done";
  drawing: PairingDrawingProps;
  keyboard: boolean;
  onBack?: () => void;
  children: ReactNode;
}

export function PairingPage({ size, drawing, keyboard, onBack, children }: PairingPageProps) {
  return (
    <>
      <main className={clsx(styles.page, keyboard && styles.hasKeyboard)}>
        <div className={clsx(styles.layout, styles[size])}>
          <div className={styles.hero}>
            <div className={styles.ground} />
            <div className={styles.drawing}>
              <PairingDrawing {...drawing} />
            </div>
            {onBack && (
              <IconButton
                icon={ArrowLeftIcon}
                label={LINK_WORDS.back}
                className={styles.back}
                onClick={onBack}
              />
            )}
          </div>
          {children}
        </div>
      </main>
      {keyboard && (
        <p className={styles.keyboard} aria-hidden="true">
          {LINK_WORDS.keyboard}
        </p>
      )}
    </>
  );
}
