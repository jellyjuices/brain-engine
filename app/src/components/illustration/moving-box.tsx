import styles from "./home-scene.module.css";

export function MovingBox() {
  return (
    <g transform="translate(-122 0)">
      <path className={styles.page} d="M-16 8 L-12 -18 L8 -15 L8 8 Z" />
      <path className={styles.words} d="M-7 -11 L3 -9.500 M-8 -5 L2 -3.500" />
      <path className={styles.pageBack} d="M2 8 L8 -10 L24 -5 L20 8 Z" />
      <path
        className={styles.flap}
        d="M-26 8 L-38 -2 L-30 -6 L-20 8 Z M26 8 L38 -1 L31 -6 L20 8 Z"
      />
      <path className={styles.box} d="M-27 6 L27 6 L27 52 Q27 60 19 60 L-19 60 Q-27 60 -27 52 Z" />
      <path className={styles.tape} d="M0 6 L0 22" />
    </g>
  );
}
