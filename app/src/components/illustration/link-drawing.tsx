import { Brain } from "./ink-brain.tsx";
import { HomeComputer, Laptop, Phone } from "./ink-devices.tsx";
import { Place, Stroke } from "./ink.tsx";
import { SittingPerson } from "./sitting-person.tsx";

export function LinkDrawing() {
  return (
    <>
      <Stroke points="104,68 122,34 170,16 224,22 254,48 262,84" />
      <Stroke points="180,214 206,204 218,216 210,232" />
      <Place x={104} y={182} size={0.9}>
        <HomeComputer>
          <Brain y={-3} mood="happy" />
        </HomeComputer>
      </Place>
      <Place x={410} flip>
        <SittingPerson
          hand={
            <Place x={146} y={122} size={0.6} turn={8} flip>
              <Phone on />
            </Place>
          }
        />
      </Place>
      <Place x={190} y={274} size={0.84}>
        <Laptop />
      </Place>
    </>
  );
}
