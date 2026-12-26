import { SmallBrain } from "./ink-brain.tsx";
import { HomeComputer, Laptop, Phone, Tablet } from "./ink-devices.tsx";
import { Place, Stroke } from "./ink.tsx";
import { SittingPerson } from "./sitting-person.tsx";

export function LinkDrawing() {
  return (
    <>
      <Stroke points="62,140 74,60 146,14 250,10 326,40 350,124" />
      <Stroke points="62,140 78,84 124,58 170,70 196,98" />
      <Stroke points="62,140 82,122 114,128 138,160 144,218" />
      <Place x={62} y={214} size={0.56}>
        <HomeComputer>
          <SmallBrain x={0} y={0} size={1.05} />
        </HomeComputer>
      </Place>
      <Place x={346} y={196} size={1.12} turn={4}>
        <Tablet />
      </Place>
      <Place x={352} flip>
        <SittingPerson
          hand={
            <Place x={146} y={122} size={0.52} turn={8} flip>
              <Phone on />
            </Place>
          }
        />
      </Place>
      <Place x={150} y={273} size={0.86}>
        <Laptop />
      </Place>
    </>
  );
}
