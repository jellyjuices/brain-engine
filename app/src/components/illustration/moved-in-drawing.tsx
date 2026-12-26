import { Brain, BrainArm } from "./ink-brain.tsx";
import { HomeComputer } from "./ink-devices.tsx";
import { OpenHand } from "./ink-person.tsx";
import { NotesBox } from "./ink-things.tsx";
import { Place } from "./ink.tsx";
import { SittingPerson } from "./sitting-person.tsx";

export function MovedInDrawing() {
  return (
    <>
      <Place x={254} y={160} size={1.1}>
        <HomeComputer>
          <BrainArm points="-38,-8 -62,-16 -63,-33" turn={-6} />
          <Brain x={4} y={3} mood="happy" turn={-4} />
        </HomeComputer>
        <BrainArm points="50,18 66,30 62,52" turn={172} />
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
