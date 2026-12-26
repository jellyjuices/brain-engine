import clsx from "clsx";
import { BrainHand, InkBrain, type Mood } from "@/components/illustration/ink-brain.tsx";
import { Limb, Place, Shape, Stroke } from "@/components/illustration/ink.tsx";
import styles from "./pairing-drawing-halves.module.css";

export function HouseHalf() {
  return (
    <>
      <Shape points="-100,-40! -101,-84! -84,-85! -83,-40!" />
      <Shape points="-117,62! -119,10 -118,-40! -60,-82! 20,-26! 20,62!" />
      <Limb fill="ink" points="-129,-32,2.6 -94,-60,3.4 -60,-86,2.6" />
      <Limb fill="ink" points="20,-25,3 -20,-57,3.4 -60,-86,2.6" />
    </>
  );
}

export function PhoneHalf() {
  return (
    <>
      <Shape points="-20,-86! 40,-87 74,-86 85,-76 87,-8 85,58 75,68 40,69 -20,68!" />
      <Shape points="-20,-74! 40,-75 68,-74 75,-68 76,-8 75,46 68,53 40,54 -20,53!" />
      <Stroke points="30,61 44,61" />
    </>
  );
}

export function LaptopHalf() {
  return (
    <>
      <Shape points="-20,-64! 60,-65 128,-64 139,-54 140,0 139,58! -20,58!" />
      <Shape points="-20,-52! 60,-53 122,-52 128,-46 129,0 128,46! -20,46!" />
      <Shape points="-20,56! 70,57 158,55! 153,65 142,68 70,69 -20,68!" />
    </>
  );
}

const DOWN = { points: "48,12,5 63,26,5 60,42,4", x: 60, y: 43, turn: 172 };
const UP = { points: "46,2,5 63,-8,5 62,-34,4", x: 62, y: -35, turn: 6 };
const HIGH = { points: "44,-6,5 60,-22,5 54,-48,4", x: 54, y: -50, turn: 0 };

function Arm({ arm, flip }: { arm: typeof DOWN; flip?: boolean }) {
  return (
    <Place flip={flip}>
      <Limb fill="accent" points={arm.points} />
      <Place x={arm.x} y={arm.y} turn={arm.turn}>
        <BrainHand />
      </Place>
    </Place>
  );
}

export interface SplitBrainProps {
  mood: Mood;
  greets: boolean;
  isWhole: boolean;
}

export function SplitBrain({ mood, greets, isWhole }: SplitBrainProps) {
  const rest = isWhole ? HIGH : DOWN;
  return (
    <>
      <Arm arm={greets ? UP : rest} flip />
      <Arm arm={rest} />
      <InkBrain mood={mood} split={!isWhole} />
    </>
  );
}

export function Edge({ top, isWhole }: { top: number; isWhole: boolean }) {
  return (
    <>
      <Stroke points={`0,${top} 0,-37|0,38 0,${top < -60 ? 68 : 62}`} />
      <g className={clsx(styles.cut, isWhole && styles.isWhole)}>
        <Stroke points="0,-37 0,38" />
      </g>
    </>
  );
}
