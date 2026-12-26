import { BrainHand, BrainLegs, InkBrain } from "./ink-brain.tsx";
import { House } from "./ink-things.tsx";
import { Limb, Place } from "./ink.tsx";
import { HelperInside, HelperOutside, LinkedDevices, SavedAnswers } from "./ready-parts.tsx";

export interface ReadyDrawingProps {
  helper?: "home" | "away";
  answers?: boolean;
  devices?: boolean;
}

function CheeringBrain({ x }: { x: number }) {
  return (
    <>
      <BrainLegs x={x} />
      <Place x={x} y={212}>
        <Limb fill="accent" points="-46,-4,5 -61,-20,5 -54,-44,4" />
        <Place x={-54} y={-46} turn={-6}>
          <BrainHand />
        </Place>
        <Limb fill="accent" points="46,-6,5 60,-22,5 53,-46,4" />
        <Place x={53} y={-48} turn={6}>
          <BrainHand />
        </Place>
        <Place size={1.1} turn={-3}>
          <InkBrain mood="happy" />
        </Place>
      </Place>
    </>
  );
}

export function ReadyDrawing({ helper, answers, devices }: ReadyDrawingProps) {
  return (
    <>
      {helper === "away" && <HelperOutside />}
      {devices && <LinkedDevices />}
      <Place x={200} y={276} size={1.68}>
        <House />
      </Place>
      {answers && <SavedAnswers />}
      {helper === "home" && <HelperInside />}
      <CheeringBrain x={helper === "home" ? 158 : 200} />
    </>
  );
}
