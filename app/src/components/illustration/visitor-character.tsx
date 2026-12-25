import styles from "./visitor-character.module.css";

export function VisitorCharacter() {
  return (
    <>
      <path className={styles.coat} d="M-19 60 L-19 34 Q-19 16 0 16 Q19 16 19 34 L19 60 Z" />
      <path className={styles.arm} d="M13 32 Q20 40 14 46" />
      <circle className={styles.head} cx="0" cy="2" r="16" />
      <path className={styles.hat} d="M-17 0 Q-18 -17 0 -18 Q18 -17 17 0 Q0 -8 -17 0 Z" />
      <circle className={styles.hat} cx="0" cy="-20" r="4.5" />
      <circle className={styles.face} cx="0" cy="4" r="2.2" />
      <circle className={styles.face} cx="10" cy="4" r="2.2" />
      <path className={styles.grin} d="M2 9.5 Q5 12 8 9.5" />
      <path className={styles.scarf} d="M-13 18 Q0 25 13 18" />
    </>
  );
}
