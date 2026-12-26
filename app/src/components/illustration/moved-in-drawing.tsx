import { BrainHand, InkBrain } from "./ink-brain.tsx";
import { HomeComputer } from "./ink-devices.tsx";
import { OpenHand } from "./ink-person.tsx";
import { NotesBox } from "./ink-things.tsx";
import { Limb, Place } from "./ink.tsx";
import { SittingPerson } from "./sitting-person.tsx";

export function MovedInDrawing() {
  return (
    <>
      <Place x={254} y={160} size={1.1}>
        <HomeComputer>
          <Limb fill="accent" points="-38,-8,5 -62,-16,5 -63,-32,4" />
          <Place x={-63} y={-34} turn={-6}>
            <BrainHand />
          </Place>
          <Place x={4} y={6} size={1.04} turn={-4}>
            <InkBrain mood="happy" />
          </Place>
        </HomeComputer>
        <Limb fill="accent" points="50,18,5 66,30,5 62,52,4" />
        <Place x={62} y={52} turn={172}>
          <BrainHand />
        </Place>
      </Place>
      <Place x={354} y={276}>
        <NotesBox />
      </Place>
      <SittingPerson
        hand={
          <Place x={129} y={146} turn={10}>
            <OpenHand />
          </Place>
        }
      />
    </>
  );
}
