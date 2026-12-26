import { useId } from "react";
import clsx from "clsx";
import { closedCurve } from "@/components/illustration/curve.ts";
import type { Mood } from "@/components/illustration/ink-brain.tsx";
import { LINE } from "@/components/illustration/ink.tsx";
import { Edge, HouseHalf, LaptopHalf, PhoneHalf, SplitBrain } from "./pairing-drawing-halves.tsx";
import styles from "./pairing-drawing.module.css";

export type Pose = "apart" | "near" | "close" | "joined";

export interface PairingDrawingProps {
  pose: Pose;
  mood: Mood;
  laptop: boolean;
}

const GROUND =
  "-180,-8 -168,-72 -112,-106 -20,-112 74,-110 136,-80 152,-6 140,62 84,92 -20,97 -114,93 -168,58";
const WIDE_GROUND =
  "-180,-8 -168,-72 -112,-106 10,-112 136,-108 204,-78 220,-6 206,62 142,92 10,97 -114,93 -168,58";

export function PairingDrawing({ pose, mood, laptop }: PairingDrawingProps) {
  const left = useId();
  const right = useId();
  const overlap = useId();
  const isWhole = pose === "joined";
  const brain = (
    <SplitBrain mood={mood} greets={pose === "apart" && mood === "hope"} isWhole={isWhole} />
  );
  return (
    <svg
      className={clsx(styles.drawing, styles[pose])}
      viewBox={laptop ? "-186 -116 412 216" : "-186 -116 344 216"}
      strokeWidth={LINE}
      aria-hidden="true"
    >
      <path className={styles.ground} d={closedCurve(laptop ? WIDE_GROUND : GROUND)} />
      <clipPath id={left}>
        <rect x="-140" y="-100" width="141.5" height="200" />
      </clipPath>
      <clipPath id={right}>
        <rect x="0" y="-100" width="170" height="200" />
      </clipPath>
      <clipPath id={overlap}>
        <rect x="-1.5" y="-100" width="171.5" height="200" />
      </clipPath>
      <g className={styles.server}>
        <g clipPath={`url(#${left})`}>
          <HouseHalf />
          {brain}
        </g>
        <Edge top={-42} isWhole={isWhole} />
      </g>
      <g className={styles.device}>
        <g clipPath={`url(#${right})`}>{laptop ? <LaptopHalf /> : <PhoneHalf />}</g>
        <g clipPath={`url(#${overlap})`}>{brain}</g>
        <Edge top={laptop ? -64 : -86} isWhole={isWhole} />
      </g>
    </svg>
  );
}
