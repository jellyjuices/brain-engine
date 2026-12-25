import { BrainCharacter } from "./brain-character.tsx";
import styles from "./home-scene.module.css";

function LinkedPhone() {
  return (
    <>
      <rect className={styles.deviceBody} x="-180" y="-22" width="50" height="82" rx="11" />
      <rect
        className={styles.deviceScreen}
        x="-174.500"
        y="-16.500"
        width="39"
        height="71"
        rx="6"
      />
      <g transform="translate(-155 19) scale(0.32)">
        <BrainCharacter mood="happy" />
      </g>
    </>
  );
}

function LinkedLaptop() {
  return (
    <>
      <path
        className={styles.deviceBody}
        d="M124 6 Q124 -3 133 -3 L185 -3 Q194 -3 194 6 L194 54 L124 54 Z"
      />
      <rect className={styles.deviceScreen} x="129.500" y="2.500" width="59" height="47" rx="4" />
      <path
        className={styles.deviceBase}
        d="M116 53 L202 53 Q202 61 194 61 L124 61 Q116 61 116 53 Z"
      />
      <g transform="translate(159 25) scale(0.37)">
        <BrainCharacter mood="happy" />
      </g>
    </>
  );
}

export function LinkedDevices({ apart = 0 }: { apart?: number }) {
  const plug = 126 + apart;
  return (
    <>
      <path className={styles.wire} pathLength={1} d="M-86 14 C-100 42 -116 40 -132 18" />
      <path
        className={styles.wire}
        pathLength={1}
        d={`M86 14 C${98 + apart * 0.4} 44 ${112 + apart * 0.7} 42 ${plug} 20`}
      />
      <g className={styles.arrive}>
        <LinkedPhone />
      </g>
      <g transform={`translate(${apart} 0)`}>
        <g className={styles.arrive}>
          <LinkedLaptop />
        </g>
      </g>
    </>
  );
}
