import { useId } from "react";
import styles from "./illustration.module.css";

const CONE = "M147 46 L228 108 Q236 117 224 118 L128 119 Z";

const BRAIN =
  "M-46 29 A15 15 0 0 1 -53 5 A15 15 0 0 1 -43 -20 A16 16 0 0 1 -21 -36 A14 14 0 0 1 0 -37 A14 14 0 0 1 21 -36 A16 16 0 0 1 43 -20 A15 15 0 0 1 53 5 A15 15 0 0 1 46 29 C50 40 49 52 42 52 C35 52 38 42 31 42 C24 42 27 58 18 58 C9 58 13 44 6 44 C-1 44 1 52 -7 52 C-15 52 -12 43 -20 43 C-28 43 -25 56 -34 56 C-43 56 -51 42 -46 29 Z";

const PUDDLE =
  "M10 124 C6 114 20 109 34 111 L108 108 C118 108 118 98 126 98 C134 98 131 109 138 112 C150 114 158 121 152 128 C146 135 128 131 116 134 C100 139 82 135 66 137 C48 139 32 137 27 132 C22 129 13 131 10 124 Z";

export function OfflineIllustration() {
  const cone = useId();
  return (
    <svg className={styles.illustration} viewBox="0 0 240 144" aria-hidden="true">
      <ellipse className={styles.ground} cx="124" cy="126" rx="114" ry="9" />
      <clipPath id={cone}>
        <path d={CONE} />
      </clipPath>
      <path className={styles.cone} d={CONE} />
      <g clipPath={`url(#${cone})`}>
        <path
          className={styles.waffle}
          transform="translate(231 117) rotate(22)"
          d="M-124 -44 L-36 44 M-104 -44 L-16 44 M-84 -44 L4 44 M-64 -44 L24 44 M-44 -44 L44 44 M-124 44 L-36 -44 M-104 44 L-16 -44 M-84 44 L4 -44 M-64 44 L24 -44 M-44 44 L44 -44"
        />
      </g>
      <ellipse
        className={styles.coneMouth}
        cx="137.5"
        cy="82.5"
        rx="12"
        ry="38"
        transform="rotate(14.6 137.5 82.5)"
      />
      <path className={styles.puddle} d={PUDDLE} />
      <g transform="translate(68 71) rotate(-6)">
        <path className={styles.brain} d={BRAIN} />
        <g className={styles.folds}>
          <path d="M0 -36 C5 -28 -5 -20 0 -10 C2 -6 1 -3 -1 -1" />
          <path d="M-21 -35 C-23 -26 -10 -27 -11 -18 C-12 -11 -22 -12 -21 -19" />
          <path d="M-43 -19 C-35 -23 -28 -16 -33 -10 C-36 -5 -27 -1 -21 -5 C-17 -8 -13 -6 -12 -3" />
          <path d="M-52 5 C-46 1 -41 2 -40 7 C-39 12 -34 11 -32 8" />
          <path d="M21 -35 C24 -28 11 -25 13 -17 C15 -11 23 -13 23 -19" />
          <path d="M43 -19 C36 -24 28 -17 33 -11 C37 -6 29 0 22 -4 C18 -7 13 -7 12 -3" />
          <path d="M52 5 C47 0 41 2 40 7 C39 12 34 11 32 8" />
        </g>
        <path className={styles.gloss} d="M-46 -8 C-47 -11 -45 -14 -42 -15 M-37 -25 L-35 -27" />
        <ellipse className={styles.cheek} cx="-22" cy="24" rx="5" ry="3.2" />
        <ellipse className={styles.cheek} cx="22" cy="24" rx="5" ry="3.2" />
        <circle className={styles.eye} cx="-13" cy="16" r="3.4" />
        <circle className={styles.eye} cx="13" cy="16" r="3.4" />
        <path className={styles.smile} d="M-5 22 Q0 27 5 22" />
      </g>
      <g className={styles.sprinkles}>
        <path className={styles.seafoam} d="M126 121 L132 118" />
        <path className={styles.yellow} d="M112 126 L118 128" />
        <path className={styles.sky} d="M17 119 L22 122" />
        <path className={styles.sky} d="M182 129 L187 131" />
        <path className={styles.yellow} d="M166 129 L172 127" />
      </g>
    </svg>
  );
}
