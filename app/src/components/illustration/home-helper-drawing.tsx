import { BrainHand, BrainLegs, InkBrain } from "./ink-brain.tsx";
import { StandingHelper } from "./ink-helper.tsx";
import { GripHand } from "./ink-person.tsx";
import { Page } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function BigHouse() {
  return (
    <>
      <Shape points="288,110! 286,24! 316,23! 318,110!" />
      <Shape points="58,276! 55,200 57,118! 200,24! 343,117! 345,200 342,276!" />
      <Limb fill="ink" points="36,132,3 118,78,4 200,20,3.6" />
      <Limb fill="ink" points="364,131,3 283,78,4 200,20,3.6" />
      <Stroke points="22,277 200,275 380,277" />
    </>
  );
}

function Glass() {
  return (
    <>
      <Limb fill="ink" points="12,12,2 26,24,3.4" />
      <Shape points="-17,0 -12,-12 0,-17 12,-12 17,0 12,12 0,17 -12,12" />
      <Stroke points="-8,-3 -3,-9" />
    </>
  );
}

export function HomeHelperDrawing() {
  return (
    <>
      <BigHouse />
      <BrainLegs x={124} />
      <Place x={126} y={204} size={1.12} turn={-5}>
        <InkBrain mood="happy" />
      </Place>
      <Place x={280} y={273} size={1.06}>
        <StandingHelper />
      </Place>
      <Place x={208} y={196} size={1.3} turn={4}>
        <Page />
      </Place>
      <Limb fill="accent" points="156,226,5 170,240,5 184,232,4" />
      <Place x={184} y={234} turn={62}>
        <BrainHand />
      </Place>
      <Place x={210} y={184}>
        <Glass />
      </Place>
      <Limb points="276,210,7 258,228,6 240,212,5" />
      <Place x={240} y={213} turn={-30}>
        <GripHand />
      </Place>
    </>
  );
}
