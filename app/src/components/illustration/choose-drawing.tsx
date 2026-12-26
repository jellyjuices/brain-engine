import { BrainHand, BrainLegs, InkBrain } from "./ink-brain.tsx";
import { HelperOnCloud, StandingHelper } from "./ink-helper.tsx";
import { OpenHand } from "./ink-person.tsx";
import { House } from "./ink-things.tsx";
import { Dot, Limb, Place, Stroke } from "./ink.tsx";

function HelperAtHome() {
  return (
    <>
      <Place x={84} y={276} size={1.16}>
        <House />
      </Place>
      <Place x={76} y={273} size={0.92}>
        <StandingHelper />
        <Limb points="9,-60,6 30,-60,5 40,-78,4" />
        <Place x={41} y={-79} size={0.85} turn={14}>
          <OpenHand />
        </Place>
        <Limb points="-9,-60,6 -28,-48,5 -20,-34,4" />
      </Place>
    </>
  );
}

function HelperFarAway() {
  return (
    <>
      <Dot x={388} y={30} r={2.4} />
      <Dot x={262} y={26} r={2.4} />
      <Dot x={250} y={84} r={2.4} />
      <Place x={326} y={130} size={0.86}>
        <HelperOnCloud>
          <Limb points="-10,-34,6 -36,-32,5 -50,-54,4" />
          <Place x={-51} y={-56} size={0.92} turn={-16}>
            <OpenHand />
          </Place>
        </HelperOnCloud>
      </Place>
    </>
  );
}

export function ChooseDrawing() {
  return (
    <>
      <HelperAtHome />
      <HelperFarAway />
      <BrainLegs x={236} />
      <Place x={236} y={206} size={1.12} turn={-3}>
        <InkBrain mood="curious" />
      </Place>
      <Limb fill="accent" points="288,214,5 294,242,5 268,246,4" />
      <Place x={268} y={247} turn={-34}>
        <BrainHand />
      </Place>
      <Stroke points="226,122 230,113 240,112 246,120 242,129 235,134 235,140" />
      <Dot x={235} y={150} r={3} />
    </>
  );
}
