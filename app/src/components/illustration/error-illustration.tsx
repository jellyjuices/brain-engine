import styles from "./illustration.module.css";

export function ErrorIllustration() {
  return (
    <svg className={styles.illustration} viewBox="0 0 240 144" aria-hidden="true">
      <ellipse className={styles.ground} cx="122" cy="126" rx="110" ry="9" />
      <path
        className={styles.cable}
        d="M118 108 C140 108 138 127 156 126 C172 125 164 106 178 106 L190 106"
      />
      <path className={styles.prongs} d="M204 101 L214 101 M204 111 L214 111" />
      <path
        className={styles.cone}
        d="M190 96 L198 94 Q206 94 206 101 L206 111 Q206 118 198 118 L190 116 Q186 106 190 96 Z"
      />
      <rect className={styles.foot} x="36" y="116" width="18" height="11" rx="4" />
      <rect className={styles.foot} x="98" y="116" width="18" height="11" rx="4" />
      <path
        className={styles.server}
        d="M24 58 Q24 48 32 43 L66 21 Q76 15 86 21 L120 43 Q128 48 128 58 L128 106 Q128 120 114 120 L38 120 Q24 120 24 106 Z"
      />
      <path
        className={styles.roof}
        d="M32 43 L66 21 Q76 15 86 21 L120 43 Q128 48 128 58 L128 60 L24 60 L24 58 Q24 48 32 43 Z"
      />
      <path className={styles.vents} d="M64 38 L88 38 M58 47 L94 47 M40 108 L64 108" />
      <circle className={styles.light} cx="110" cy="108" r="3.5" />
      <path
        className={styles.asleep}
        d="M56 80 Q61 85 66 80 M86 80 Q91 85 96 80 M72 90 Q76 87 80 90"
      />
      <ellipse className={styles.cheek} cx="52" cy="90" rx="5" ry="3.2" />
      <ellipse className={styles.cheek} cx="100" cy="90" rx="5" ry="3.2" />
      <path
        className={styles.snore}
        d="M140 42 L150 42 L140 54 L150 54 M160 22 L174 22 L160 38 L174 38"
      />
    </svg>
  );
}
