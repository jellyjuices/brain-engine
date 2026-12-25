import { useId } from "react";
import clsx from "clsx";
import { BrainCharacter, type Mood } from "@/components/illustration/brain-character.tsx";
import styles from "./pairing-drawing.module.css";

export type Pose = "apart" | "near" | "close" | "joined";

export interface PairingDrawingProps {
  pose: Pose;
  mood: Mood;
  laptop: boolean;
}

function HomeServer() {
  return (
    <>
      <path className={styles.metal} d="M-98 -84 L-82 -84 L-82 -56 L-98 -48 Z" />
      <rect className={styles.metal} x="-106" y="56" width="20" height="12" rx="4" />
      <rect className={styles.metal} x="-34" y="56" width="20" height="12" rx="4" />
      <path
        className={styles.wall}
        d="M2 60 L2 -43 L-58 -84 L-118 -42 L-118 46 Q-118 60 -104 60 Z"
      />
      <path className={styles.roof} d="M-122 -40 L-62 -83 Q-57 -86.5 -52 -83 L4 -43" />
      <rect className={styles.window} x="-102" y="-28" width="28" height="28" rx="7" />
      <path
        className={styles.lines}
        d="M-88 -28 L-88 0 M-102 -14 L-74 -14 M-102 28 L-74 28 M-102 40 L-82 40"
      />
    </>
  );
}

function Phone() {
  return (
    <>
      <path className={styles.body} d="M0 -86 L70 -86 Q86 -86 86 -70 L86 52 Q86 68 70 68 L0 68 Z" />
      <path
        className={styles.screen}
        d="M0 -78 L68 -78 Q78 -78 78 -68 L78 50 Q78 60 68 60 L0 60 Z"
      />
      <path className={styles.speaker} d="M28 -70 L44 -70" />
    </>
  );
}

function Laptop() {
  return (
    <>
      <path className={styles.body} d="M0 -62 L128 -62 Q140 -62 140 -50 L140 60 L0 60 Z" />
      <path className={styles.screen} d="M0 -54 L124 -54 Q132 -54 132 -46 L132 52 L0 52 Z" />
      <path className={styles.base} d="M0 58 L156 58 Q156 68 146 68 L0 68 Z" />
    </>
  );
}

export function PairingDrawing({ pose, mood, laptop }: PairingDrawingProps) {
  const left = useId();
  const right = useId();
  return (
    <svg
      className={clsx(styles.drawing, styles[pose])}
      viewBox={laptop ? "-162 -96 356 172" : "-162 -96 288 172"}
      aria-hidden="true"
    >
      <clipPath id={left}>
        <rect x="-140" y="-100" width="141.5" height="200" />
      </clipPath>
      <clipPath id={right}>
        <rect x="0" y="-100" width="170" height="200" />
      </clipPath>
      <g className={styles.server}>
        <g clipPath={`url(#${left})`}>
          <HomeServer />
          <BrainCharacter mood={mood} />
        </g>
      </g>
      <g className={styles.device}>
        <g clipPath={`url(#${right})`}>
          {laptop ? <Laptop /> : <Phone />}
          <BrainCharacter mood={mood} />
        </g>
      </g>
    </svg>
  );
}
