import clsx from "clsx";
import { BrainCharacter, type Mood } from "./brain-character.tsx";
import { HomeHouse } from "./home-house.tsx";
import { LampCharacter, type LampState } from "./lamp-character.tsx";
import { LinkedDevices } from "./linked-devices.tsx";
import { MovingBox } from "./moving-box.tsx";
import { NightSky, QuestionBubble } from "./night-talk.tsx";
import { VisitorCharacter } from "./visitor-character.tsx";
import styles from "./home-scene.module.css";

export interface HomeSceneProps {
  mood?: Mood;
  box?: boolean;
  lamp?: { state: LampState; place: "inside" | "outside" };
  visitor?: boolean;
  devices?: boolean;
  night?: boolean;
}

const LAMP_INSIDE = 52;
const LAMP_OUTSIDE = 120;
const LAPTOP_MOVES = 62;

function brainSpot({ night, visitor, lamp }: HomeSceneProps) {
  if (night) return { x: 36, size: 0.82 };
  const lampInside = lamp?.place === "inside";
  if (visitor) return lampInside ? { x: -13, size: 0.6 } : { x: 28, size: 0.82 };
  return { x: lampInside ? -34 : 0, size: 0.82 };
}

export function HomeScene(props: HomeSceneProps) {
  const { mood = "hope", box, lamp, visitor, devices, night } = props;
  const outside = lamp?.place === "outside";
  const spot = brainSpot(props);
  const wide = devices && outside;
  return (
    <svg
      className={clsx(
        styles.scene,
        night && styles.isNight,
        !devices && styles.isNear,
        wide && styles.isFar,
      )}
      viewBox="-204 -132 408 208"
      aria-hidden="true"
    >
      <g className={styles.camera}>
        <ellipse
          className={styles.ground}
          cx={wide ? 32 : 0}
          cy="66"
          rx={devices ? 208 : 158}
          ry="8"
        />
        {night && <NightSky />}
        {devices && <LinkedDevices apart={wide ? LAPTOP_MOVES : 0} />}
        <HomeHouse />
        {lamp && (
          <g transform={`translate(${outside ? LAMP_OUTSIDE : LAMP_INSIDE} 0)`}>
            <g className={styles.arrive}>
              <LampCharacter state={lamp.state} />
            </g>
          </g>
        )}
        {visitor && (
          <g transform="translate(-60 0)">
            <g className={styles.arrive}>
              <VisitorCharacter />
            </g>
          </g>
        )}
        <g
          className={styles.brainSpot}
          style={{ translate: `${spot.x}px ${58 - spot.size * 46}px` }}
        >
          <g transform={`scale(${spot.size})`}>
            <BrainCharacter mood={mood} />
          </g>
        </g>
        {box && (
          <g transform="translate(-122 0)">
            <MovingBox />
          </g>
        )}
        {night && <QuestionBubble />}
      </g>
    </svg>
  );
}
