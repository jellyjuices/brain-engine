import type { ReactNode } from "react";
import { Eye } from "./ink-eye.tsx";
import { Cloud } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";
import styles from "./ink.module.css";

const STAR =
  "M2 -46 C7 -22 19 -11 45 -3 C20 5 10 15 3 42 C-6 18 -17 8 -44 1 C-19 -8 -7 -19 2 -46 Z";

export function HelperHead({ asleep, talks }: { asleep?: boolean; talks?: boolean }) {
  return (
    <>
      <path className={styles.ink} d={STAR} />
      {asleep ? (
        <path className={styles.onInk} d="M-13 -5 C-11 -1 -6 -1 -4 -5 M7 -6 C9 -2 14 -2 16 -6" />
      ) : (
        <>
          <Eye x={-7} y={-6} r={3.2} onInk />
          <Eye x={11} y={-7} r={3.2} onInk />
        </>
      )}
      {talks ? (
        <path
          className={styles.openOnInk}
          d="M-6 4 C-1 6 5 6 10 3 C10 12 5 16 2 16 C-2 16 -6 11 -6 4 Z"
        />
      ) : (
        <path className={styles.onInk} d="M-4 5 C-1 9 5 9 8 4" />
      )}
    </>
  );
}

export function Collar({ y }: { y: number }) {
  return (
    <>
      <Shape points={`-10,${y} -9,${y - 11} 0,${y - 13} 9,${y - 11} 10,${y}`} />
      <Stroke points={`-9,${y - 3} 0,${y - 1} 10,${y - 3}`} />
    </>
  );
}

export function StandingHelper() {
  return (
    <>
      <Limb fill="ink" points="-7,-40,5 -8,-20,4 -8,-5,4" />
      <Limb fill="ink" points="8,-40,5 9,-20,4 9,-5,4" />
      <Shape fill="ink" points="-13,1! -12,-6 -4,-7 4,1!" />
      <Shape fill="ink" points="4,1! 5,-6 13,-7 21,1!" />
      <Place y={-112} turn={5}>
        <HelperHead />
      </Place>
      <Shape points="-15,-37 -15,-58 -9,-70 9,-70 15,-58 16,-37 0,-34" />
      <Collar y={-68} />
      <Stroke points="-14,-46 0,-43 15,-46" />
    </>
  );
}

export function HelperOnCloud({ talks, children }: { talks?: boolean; children?: ReactNode }) {
  return (
    <>
      <Place y={4}>
        <Cloud />
      </Place>
      <Place y={-90} turn={-9} size={1.06}>
        <HelperHead talks={talks} />
      </Place>
      <Shape points="-17,-4 -16,-32 -9,-47 9,-47 16,-32 18,-4 0,-1" />
      <Collar y={-45} />
      <Limb fill="ink" points="-8,-6,6 -24,3,5 -26,30,4" />
      <Limb fill="ink" points="9,-6,6 26,4,5 26,32,4" />
      <Shape fill="ink" points="-37,36! -36,29 -27,28 -18,36!" />
      <Shape fill="ink" points="17,38! 18,31 27,30 37,38!" />
      {children}
    </>
  );
}
