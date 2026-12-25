import clsx from "clsx";
import scene from "./home-scene.module.css";
import styles from "./lamp-character.module.css";

export type LampState = "off" | "on" | "asleep";

function LampFace({ asleep }: { asleep: boolean }) {
  if (asleep) return <path className={styles.shut} d="M-13 -3 Q-9 1 -5 -3 M4 -3 Q8 1 12 -3" />;
  return (
    <>
      <circle className={styles.lampEye} cx="-9" cy="-2" r="2.6" />
      <circle className={styles.lampEye} cx="8" cy="-2" r="2.6" />
      <path className={styles.shut} d="M-4 4 Q-0.5 7 3 4" />
    </>
  );
}

function LampHead({ on, asleep }: { on: boolean; asleep: boolean }) {
  return (
    <g transform="translate(4 -22)">
      <g className={clsx(styles.shade, asleep && styles.isAsleep)}>
        {on && <ellipse className={styles.bulb} cx="0" cy="10" rx="11" ry="6" />}
        <path
          className={styles.hood}
          d="M-10 -18 Q0 -24 10 -18 L23 6 Q25 11 19 11 L-19 11 Q-25 11 -23 6 Z"
        />
        <LampFace asleep={asleep} />
      </g>
    </g>
  );
}

export function LampCharacter({ state }: { state: LampState }) {
  const on = state === "on";
  const asleep = state === "asleep";
  return (
    <>
      {on && <path className={styles.beam} d="M-36 -8 L-9 -18 L16 56 L-46 56 Z" />}
      <g transform="translate(-20 47) rotate(-5)">
        <path className={scene.page} d="M-17 -8 L15 -8 L19 9 L-19 9 Z" />
        <path className={scene.words} d="M-10 -3 L8 -3 M-11 3 L4 3" />
      </g>
      <path className={styles.stem} d="M24 56 L24 24 L4 -20" />
      <path className={styles.foot} d="M10 60 Q10 52 24 52 Q38 52 38 60 Z" />
      <circle className={styles.joint} cx="24" cy="24" r="4.5" />
      <LampHead on={on} asleep={asleep} />
      {asleep && (
        <path
          className={styles.snore}
          d="M30 -42 L38 -42 L30 -32 L38 -32 M44 -60 L55 -60 L44 -47 L55 -47"
        />
      )}
    </>
  );
}
