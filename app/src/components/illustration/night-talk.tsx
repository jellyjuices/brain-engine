import styles from "./home-scene.module.css";

export function NightSky() {
  return (
    <>
      <path className={styles.moon} d="M126 -96 A17 17 0 1 0 143 -72 A14 14 0 0 1 126 -96 Z" />
      <path
        className={styles.stars}
        d="M-128 -84 L-128 -83.900 M-150 -46 L-150 -45.900 M-104 -104 L-104 -103.900 M152 -34 L152 -33.900 M96 -106 L96 -105.900"
      />
    </>
  );
}

export function QuestionBubble() {
  return (
    <g className={styles.arrive}>
      <path
        className={styles.asks}
        d="M34 -50 L56 -50 Q64 -50 64 -42 L64 -28 Q64 -20 56 -20 L50 -20 L44 -11 L42 -20 L34 -20 Q26 -20 26 -28 L26 -42 Q26 -50 34 -50 Z"
      />
      <path
        className={styles.question}
        d="M40 -39 Q40 -44 45 -44 Q50 -44 50 -39.500 Q50 -36 45 -34.500 L45 -33 M45 -26.500 L45 -26.400"
      />
    </g>
  );
}
