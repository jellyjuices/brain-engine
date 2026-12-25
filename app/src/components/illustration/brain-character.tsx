import styles from "./brain-character.module.css";

export type Mood = "hope" | "sad" | "happy";

const OUTLINE =
  "M-46 29 A15 15 0 0 1 -53 5 A15 15 0 0 1 -43 -20 A16 16 0 0 1 -21 -36 A14 14 0 0 1 0 -37 A14 14 0 0 1 21 -36 A16 16 0 0 1 43 -20 A15 15 0 0 1 53 5 A15 15 0 0 1 46 29 A15 15 0 0 1 23 41 A14 14 0 0 1 0 42 A14 14 0 0 1 -23 41 A15 15 0 0 1 -46 29 Z";

const FOLDS = [
  "M0 -36 C5 -28 -5 -20 0 -10 C2 -6 1 -3 -1 -1",
  "M-21 -35 C-23 -26 -10 -27 -11 -18 C-12 -11 -22 -12 -21 -19",
  "M-43 -19 C-35 -23 -28 -16 -33 -10 C-36 -5 -27 -1 -21 -5 C-17 -8 -13 -6 -12 -3",
  "M-52 5 C-46 1 -41 2 -40 7 C-39 12 -34 11 -32 8",
  "M21 -35 C24 -28 11 -25 13 -17 C15 -11 23 -13 23 -19",
  "M43 -19 C36 -24 28 -17 33 -11 C37 -6 29 0 22 -4 C18 -7 13 -7 12 -3",
  "M52 5 C47 0 41 2 40 7 C39 12 34 11 32 8",
];

const MOUTHS: Record<Mood, string> = {
  hope: "M-6 23 Q0 27 6 23",
  sad: "M-6 27 Q0 22 6 27",
  happy: "M-9 21 Q0 33 9 21 Z",
};

export function BrainCharacter({ mood }: { mood: Mood }) {
  return (
    <g transform="translate(0 4)">
      <path className={styles.brain} d={OUTLINE} />
      <path className={styles.folds} d={FOLDS.join(" ")} />
      <path className={styles.gloss} d="M-46 -8 C-47 -11 -45 -14 -42 -15 M-37 -25 L-35 -27" />
      <ellipse className={styles.cheek} cx="-24" cy="25" rx="5" ry="3.2" />
      <ellipse className={styles.cheek} cx="24" cy="25" rx="5" ry="3.2" />
      <circle className={styles.eye} cx="-14" cy="16" r="3.6" />
      <circle className={styles.eye} cx="14" cy="16" r="3.6" />
      <path className={mood === "happy" ? styles.laugh : styles.mouth} d={MOUTHS[mood]} />
    </g>
  );
}
