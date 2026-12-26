import type { ReactNode } from "react";
import { Eye } from "./ink-eye.tsx";
import { Limb, Place, Shape, Stroke, type PlaceProps } from "./ink.tsx";
import styles from "./ink.module.css";

export type Mood = "happy" | "curious" | "hope" | "sad";

type Spot = Pick<PlaceProps, "x" | "y" | "turn">;

const BRAIN_SIZE = 1.15;
const ARM_WIDTHS = [5, 5, 4];

const OUTLINE =
  "M-37 31 C-50 33 -57 22 -51 11 C-62 4 -61 -13 -48 -16 C-50 -31 -35 -40 -24 -34 C-18 -46 -3 -46 2 -37 C9 -47 26 -45 29 -33 C42 -38 53 -27 49 -15 C61 -10 62 6 52 11 C57 23 48 33 36 31 C30 42 14 42 8 36 C1 42 -11 42 -15 36 C-22 42 -33 40 -37 31 Z";

const CENTRE_FOLD = "2,-37 6,-31 1,-25 -2,-19 3,-13 0,-7";

const FOLDS =
  "-24,-34 -28,-26 -19,-23 -12,-25 -11,-17 -18,-12 -25,-14|29,-33 23,-28 29,-22 36,-20|14,-26 13,-18 20,-13 26,-14|-48,-16 -40,-19 -34,-13 -38,-6 -32,-1 -26,-4|49,-15 42,-12 41,-5 34,-3 30,-7|-51,11 -44,9 -40,13 -42,18|52,11 45,10 42,15";

const MOUTHS: Record<Mood, ReactNode> = {
  happy: <Stroke points="-12,14 -7,21 0,23 8,21 13,13" />,
  curious: <Stroke points="-7,19 1,20 9,16" />,
  hope: <Stroke points="-9,16 0,20 10,15" />,
  sad: (
    <>
      <Stroke points="-11,24 0,17 12,23" />
      <Shape points="-24,12! -19,20 -24,26 -29,20" />
      <Shape points="25,11! 30,19 25,25 20,19" />
    </>
  ),
};

export interface BrainProps extends Spot {
  mood: Mood;
  split?: boolean;
}

export function Brain({ mood, split, ...spot }: BrainProps) {
  return (
    <Place {...spot} size={BRAIN_SIZE} steady>
      <path className={styles.accent} d={OUTLINE} />
      <Stroke points={split ? FOLDS : `${CENTRE_FOLD}|${FOLDS}`} />
      <Eye x={-15} y={7} r={3.4} />
      <Eye x={16} y={6} r={3.4} />
      {MOUTHS[mood]}
    </Place>
  );
}

export function BrainArm({ points, turn }: { points: string; turn: number }) {
  const joints = points.split(" ");
  const [x, y] = joints.at(-1)!.split(",").map(Number);
  return (
    <>
      <Limb fill="accent" points={joints.map((at, i) => `${at},${ARM_WIDTHS[i]}`).join(" ")} />
      <Place x={x} y={y} turn={turn} steady>
        <Shape fill="accent" points="-4,2 -9,-3 -8,-7 -3,-6 -3,-13 1,-14 3,-7 8,-11 10,-8 4,2" />
      </Place>
    </>
  );
}

export function BrainShoe({ flip, ...spot }: Spot & Pick<PlaceProps, "flip">) {
  return (
    <Place {...spot} flip={flip} steady>
      <Shape fill="ink" points="-7,1! -7,-6 0,-8 7,-3 13,-1 14,2!" />
    </Place>
  );
}

export interface StandingBrainProps extends Pick<BrainProps, "mood" | "turn"> {
  x: number;
  base?: number;
}

export function StandingBrain({ x, base = 275, mood, turn }: StandingBrainProps) {
  return (
    <Place x={x} y={base}>
      <Limb fill="accent" points="-17,-37,5 -18,-19,5 -17,-6,4" />
      <Limb fill="accent" points="17,-37,5 19,-19,5 18,-6,4" />
      <BrainShoe x={-18} flip />
      <BrainShoe x={19} />
      <Brain y={-70} mood={mood} turn={turn} />
    </Place>
  );
}

export function CheeringBrain({ x, base = 275 }: Omit<StandingBrainProps, "mood" | "turn">) {
  return (
    <>
      <Place x={x} y={base}>
        <BrainArm points="-52,-72 -68,-88 -61,-114" turn={-6} />
        <BrainArm points="52,-74 67,-90 60,-116" turn={6} />
      </Place>
      <StandingBrain x={x} base={base} mood="happy" turn={-3} />
    </>
  );
}
