import { BrainHand, StandingBrain } from "./ink-brain.tsx";
import { HomeComputer } from "./ink-devices.tsx";
import { Page } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";
import { PageIllustration } from "./page-illustration.tsx";

function EmptyMailbox() {
  return (
    <>
      <Shape points="-5,0! -4,-54! 6,-54! 7,0!" />
      <Shape points="10,-50! 28,-50! 33,-35! 14,-33!" />
      <Shape points="-32,-50! -32,-72 -26,-84 -14,-88 18,-88 27,-82 30,-70 29,-50!" />
      <Shape fill="ink" points="7,-50! 7,-72 11,-83 19,-87 27,-82 30,-70 29,-50!" />
      <Stroke points="-21,-69 -4,-69" />
    </>
  );
}

export function ErrorIllustration() {
  return (
    <PageIllustration>
      <Place x={103} y={136} size={0.69}>
        <HomeComputer>
          <Place x={-50} y={-5} size={1.1} turn={-4}>
            <Page tick />
          </Place>
          <Place y={-5} size={1.1} turn={2}>
            <Page tick />
          </Place>
          <Place x={50} y={-5} size={1.1} turn={-2}>
            <Page tick />
          </Place>
        </HomeComputer>
      </Place>
      <Place x={208} y={208} size={1.06}>
        <EmptyMailbox />
      </Place>
      <StandingBrain x={292} y={208} size={0.6} mood="curious">
        <Limb fill="accent" points="-54,206,5 -76,208,5 -92,190,4" />
        <Place x={-93} y={188} turn={-30}>
          <BrainHand />
        </Place>
      </StandingBrain>
    </PageIllustration>
  );
}
