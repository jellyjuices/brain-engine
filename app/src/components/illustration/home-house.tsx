import styles from "./home-scene.module.css";

export function HomeHouse() {
  return (
    <>
      <path className={styles.metal} d="M-62 -88 L-44 -88 L-44 -58 L-62 -46 Z" />
      <rect className={styles.metal} x="-74" y="56" width="22" height="12" rx="4" />
      <rect className={styles.metal} x="52" y="56" width="22" height="12" rx="4" />
      <path
        className={styles.wall}
        d="M0 -92 L88 -36 L88 44 Q88 60 72 60 L-72 60 Q-88 60 -88 44 L-88 -36 Z"
      />
      <path className={styles.roof} d="M-95 -33 L-6 -89 Q0 -93 6 -89 L95 -33" />
      <rect className={styles.window} x="-14" y="-68" width="28" height="28" rx="7" />
      <path className={styles.lines} d="M0 -68 L0 -40 M-14 -54 L14 -54" />
    </>
  );
}
