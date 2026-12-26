import { BrainArm, StandingBrain } from "./ink-brain.tsx";
import { Page } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";
import { PageIllustration } from "./page-illustration.tsx";
import styles from "./ink.module.css";

function EmptySpot({ x, y }: { x: number; y: number }) {
  return (
    <Place x={x} y={y}>
      <Stroke points="0,-7 0,7" />
      <path className={styles.gap} d="M-21 12 L21 12 L21 66 L-21 66 Z" />
    </Place>
  );
}

function Clock() {
  return (
    <>
      <Limb fill="ink" points="-18,24,3 -26,36,2.6" />
      <Limb fill="ink" points="18,24,3 26,36,2.6" />
      <Shape fill="ink" points="-30,-18 -26,-30 -12,-32" />
      <Shape fill="ink" points="30,-18 26,-30 12,-32" />
      <Shape points="0,-30 21,-21 30,0 21,21 0,30 -21,21 -30,0 -21,-21" />
      <Stroke points="0,-17! 0,0! 12,7!" />
    </>
  );
}

export function TimelineIllustration() {
  return (
    <PageIllustration>
      <Stroke points="34,62 100,46 180,42 260,46 326,62" />
      <Place x={176} y={71} turn={3}>
        <Page />
      </Place>
      <EmptySpot x={234} y={45} />
      <EmptySpot x={290} y={52} />
      <Place x={262} y={170}>
        <Clock />
      </Place>
      <BrainArm points="156,138 180,130 180,102" turn={2} />
      <StandingBrain x={106} base={208} mood="hope" turn={-3} />
    </PageIllustration>
  );
}
