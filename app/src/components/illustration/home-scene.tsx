import clsx from "clsx";
import type { ReactNode } from "react";
import type { Mood } from "./brain-character.tsx";
import { BrainSpot, LampSpot, VisitorSpot, type HomeLamp } from "./home-cast.tsx";
import { HomeHouse } from "./home-house.tsx";
import { LinkedDevices } from "./linked-devices.tsx";
import { MovingBox } from "./moving-box.tsx";
import { NightSky, QuestionBubble } from "./night-talk.tsx";
import styles from "./home-scene.module.css";

export interface HomeSceneProps {
  mood?: Mood;
  box?: boolean;
  lamp?: HomeLamp;
  visitor?: boolean;
  devices?: boolean;
  night?: boolean;
}

const FRAMES = {
  near: { look: styles.isNear, x: 0, width: 158 },
  linked: { look: undefined, x: 0, width: 208 },
  far: { look: styles.isFar, x: 32, width: 208 },
};
const LAPTOP_MOVES = { near: 0, linked: 0, far: 62 };

function frameOf({ devices, lamp }: HomeSceneProps): keyof typeof FRAMES {
  if (!devices) return "near";
  return lamp?.place === "outside" ? "far" : "linked";
}

function isInside(lamp?: HomeLamp): boolean {
  return lamp?.place === "inside";
}

function Night({ children }: { children: ReactNode }) {
  return (
    <>
      <NightSky />
      {children}
      <QuestionBubble />
    </>
  );
}

function Inside({ mood, box, lamp, visitor, night }: HomeSceneProps) {
  return (
    <>
      <HomeHouse />
      {lamp && <LampSpot lamp={lamp} />}
      {visitor && <VisitorSpot />}
      <BrainSpot mood={mood} night={night} visitor={visitor} byLamp={isInside(lamp)} />
      {box && <MovingBox />}
    </>
  );
}

export function HomeScene(props: HomeSceneProps) {
  const { devices, night } = props;
  const frame = frameOf(props);
  const { look, x, width } = FRAMES[frame];
  const inside = <Inside {...props} />;
  return (
    <svg
      className={clsx(styles.scene, night && styles.isNight, look)}
      viewBox="-204 -132 408 208"
      aria-hidden="true"
    >
      <g className={styles.camera}>
        <ellipse className={styles.ground} cx={x} cy="66" rx={width} ry="8" />
        {devices && <LinkedDevices apart={LAPTOP_MOVES[frame]} />}
        {night ? <Night>{inside}</Night> : inside}
      </g>
    </svg>
  );
}
