import { StandingBrain } from "./ink-brain.tsx";
import { House, NotesBox } from "./ink-things.tsx";
import { Place, Shape, Stroke } from "./ink.tsx";
import { PageIllustration } from "./page-illustration.tsx";
import styles from "./ink.module.css";

const WAVES =
  "M-37 -10 A52 52 0 0 1 37 -10 M-24 4 A34 34 0 0 1 24 4 M-11 17 A16 16 0 0 1 11 17 M0 30 L0 30";
const SLASH = "M-32 -38 L32 36";

function NoWifi() {
  return (
    <>
      <Place line={8}>
        <path className={styles.onInk} d={WAVES} />
      </Place>
      <Place line={20}>
        <path className={styles.line} d={SLASH} />
      </Place>
      <Place line={8}>
        <path className={styles.accentOnInk} d={SLASH} />
      </Place>
    </>
  );
}

function OfflineDevice() {
  return (
    <>
      <Shape points="-50,-80 -42,-90 0,-91 43,-90 51,-79 53,0 51,80 42,90 0,91 -42,90 -51,80 -53,0" />
      <Shape
        fill="ink"
        points="-42,-70 -37,-76 0,-77 37,-76 42,-70 44,0 42,62 37,68 0,69 -37,68 -42,62 -44,0"
      />
      <Stroke points="-8,80 9,80" />
      <NoWifi />
    </>
  );
}

export function OfflineIllustration() {
  return (
    <PageIllustration>
      <Place x={114} y={208} size={1.1}>
        <House />
      </Place>
      <Place x={157} y={208} size={0.76}>
        <NotesBox />
      </Place>
      <StandingBrain x={91} y={208} size={0.62} mood="happy" />
      <Place x={264} y={122} size={0.95}>
        <OfflineDevice />
      </Place>
    </PageIllustration>
  );
}
