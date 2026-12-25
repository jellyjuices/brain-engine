import type { ReactNode } from "react";
import { ExportIcon, PlusSquareIcon } from "@phosphor-icons/react";
import styles from "./pairing-guide.module.css";

const TILES = [
  [28, 24],
  [76, 24],
  [28, 62],
  [52, 72],
  [76, 62],
] as const;

function Picture({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.picture} viewBox="0 0 120 88" aria-hidden="true">
      <rect className={styles.back} width="120" height="88" />
      {children}
    </svg>
  );
}

function SharePicture() {
  return (
    <Picture>
      <path
        className={styles.body}
        d="M16 -20 L104 -20 L104 62 Q104 78 88 78 L32 78 Q16 78 16 62 Z"
      />
      <path
        className={styles.screen}
        d="M21 -20 L99 -20 L99 60 Q99 73 86 73 L34 73 Q21 73 21 60 Z"
      />
      <path className={styles.lines} d="M31 14 L73 14 M31 24 L59 24" />
      <path className={styles.tool} d="M36 50 L32 54 L36 58 M83 49 h8 v9 h-8 Z" />
      <circle className={styles.tap} cx="60" cy="54" r="15" />
      <ExportIcon className={styles.glyph} x="49" y="42.5" width="22" height="22" weight="bold" />
    </Picture>
  );
}

function AddPicture() {
  return (
    <Picture>
      <path
        className={styles.screen}
        d="M10 100 L10 28 Q10 14 24 14 L96 14 Q110 14 110 28 L110 100 Z"
      />
      <path className={styles.lines} d="M22 32 L70 32 M22 82 L62 82" />
      <rect className={styles.tap} x="4" y="44" width="112" height="26" rx="9" />
      <PlusSquareIcon
        className={styles.glyph}
        x="8"
        y="48.5"
        width="17"
        height="17"
        weight="bold"
      />
      <text
        className={styles.words}
        x="27"
        y="60.2"
        textLength="84"
        lengthAdjust="spacingAndGlyphs"
      >
        Add to Home Screen
      </text>
    </Picture>
  );
}

function OpenPicture() {
  return (
    <Picture>
      <path
        className={styles.body}
        d="M16 100 L16 26 Q16 10 32 10 L88 10 Q104 10 104 26 L104 100 Z"
      />
      <path
        className={styles.screen}
        d="M21 100 L21 28 Q21 15 34 15 L86 15 Q99 15 99 28 L99 100 Z"
      />
      {TILES.map(([x, y]) => (
        <rect key={`${x} ${y}`} className={styles.tile} x={x} y={y} width="18" height="18" rx="5" />
      ))}
      <circle className={styles.tap} cx="60" cy="42" r="21" />
      <rect className={styles.back} x="47" y="29" width="26" height="26" rx="7.5" />
      <text className={styles.letter} x="60" y="49.5" textAnchor="middle">
        b
      </text>
    </Picture>
  );
}

export const GUIDE_PICTURES = [SharePicture, AddPicture, OpenPicture];
