import { Eye } from "./ink-eye.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";
import styles from "./ink.module.css";

type InkMood = "happy" | "curious";

const OUTLINE =
  "M-37 31 C-50 33 -57 22 -51 11 C-62 4 -61 -13 -48 -16 C-50 -31 -35 -40 -24 -34 C-18 -46 -3 -46 2 -37 C9 -47 26 -45 29 -33 C42 -38 53 -27 49 -15 C61 -10 62 6 52 11 C57 23 48 33 36 31 C30 42 14 42 8 36 C1 42 -11 42 -15 36 C-22 42 -33 40 -37 31 Z";

const MAIN_FOLDS =
  "2,-37 6,-31 1,-25 -2,-19 3,-13 0,-7|-24,-34 -28,-26 -19,-23 -12,-25 -11,-17 -18,-12 -25,-14|29,-33 23,-28 29,-22 36,-20|14,-26 13,-18 20,-13 26,-14";

const SIDE_FOLDS =
  "-48,-16 -40,-19 -34,-13 -38,-6 -32,-1 -26,-4|49,-15 42,-12 41,-5 34,-3 30,-7|-51,11 -44,9 -40,13 -42,18|52,11 45,10 42,15";

const MOUTHS: Record<InkMood, string> = {
  happy: "-9,14! 0,16 9,13! 6,21 0,24 -6,21",
  curious: "1,16 4,18 4,21 1,23 -2,21 -2,18",
};

const SMALL_LINE = 3;

export function InkBrain({ mood }: { mood: InkMood }) {
  return (
    <>
      <path className={styles.accent} d={OUTLINE} />
      <Stroke points={`${MAIN_FOLDS}|${SIDE_FOLDS}`} />
      <Eye x={-15} y={7} r={3.4} />
      <Eye x={16} y={6} r={3.4} />
      <Shape fill="ink" points={MOUTHS[mood]} />
    </>
  );
}

export function SmallBrain({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <Place x={x} y={y} size={size} line={SMALL_LINE}>
      <path className={styles.accent} d={OUTLINE} />
      <Stroke points={MAIN_FOLDS} />
      <Eye x={-15} y={7} r={5} />
      <Eye x={16} y={6} r={5} />
      <Stroke points="-8,17 0,22 9,16" />
    </Place>
  );
}

export function BrainHand() {
  return <Shape fill="accent" points="-4,2 -9,-3 -8,-7 -3,-6 -3,-13 1,-14 3,-7 8,-11 10,-8 4,2" />;
}

export function BrainShoe() {
  return <Shape fill="ink" points="-7,1! -7,-6 0,-8 7,-3 13,-1 14,2!" />;
}

export function BrainLegs({ x, flip }: { x: number; flip?: boolean }) {
  return (
    <>
      <Limb fill="accent" points={`${x - 17},238,5 ${x - 18},256,5 ${x - 17},269,4`} />
      <Limb fill="accent" points={`${x + 17},238,5 ${x + 19},256,5 ${x + 18},269,4`} />
      <Place x={x - 18} y={275} flip>
        <BrainShoe />
      </Place>
      <Place x={x + 19} y={275} flip={flip}>
        <BrainShoe />
      </Place>
    </>
  );
}
