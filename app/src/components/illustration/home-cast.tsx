import { BrainCharacter, type Mood } from "./brain-character.tsx";
import { LampCharacter, type LampState } from "./lamp-character.tsx";
import { VisitorCharacter } from "./visitor-character.tsx";
import styles from "./home-scene.module.css";

export interface HomeLamp {
  state: LampState;
  place: "inside" | "outside";
}

const LAMP_X = { inside: 52, outside: 120 };
const AT_NIGHT = { x: 36, size: 0.82 };
const BY_THE_LAMP = { alone: { x: -34, size: 0.82 }, visited: { x: -13, size: 0.6 } };
const IN_THE_ROOM = { alone: { x: 0, size: 0.82 }, visited: { x: 28, size: 0.82 } };

export function LampSpot({ lamp }: { lamp: HomeLamp }) {
  return (
    <g transform={`translate(${LAMP_X[lamp.place]} 0)`}>
      <g className={styles.arrive}>
        <LampCharacter state={lamp.state} />
      </g>
    </g>
  );
}

export function VisitorSpot() {
  return (
    <g transform="translate(-60 0)">
      <g className={styles.arrive}>
        <VisitorCharacter />
      </g>
    </g>
  );
}

export interface BrainSpotProps {
  mood?: Mood;
  night?: boolean;
  visitor?: boolean;
  byLamp: boolean;
}

export function BrainSpot({ mood = "hope", night, visitor, byLamp }: BrainSpotProps) {
  const room = byLamp ? BY_THE_LAMP : IN_THE_ROOM;
  const spot = night ? AT_NIGHT : room[visitor ? "visited" : "alone"];
  return (
    <g className={styles.brainSpot} style={{ translate: `${spot.x}px ${58 - spot.size * 46}px` }}>
      <g transform={`scale(${spot.size})`}>
        <BrainCharacter mood={mood} />
      </g>
    </g>
  );
}
