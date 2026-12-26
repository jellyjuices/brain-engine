import { SmallBrain } from "./ink-brain.tsx";
import { HomeComputer, Phone } from "./ink-devices.tsx";
import { GripHand, Head, OpenHand, Shoe } from "./ink-person.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function StridingPerson() {
  return (
    <>
      <Limb points="232,134,8 196,152,7 178,182,5" />
      <Place x={176} y={184} turn={200}>
        <OpenHand />
      </Place>
      <Limb fill="ink" points="224,196,12 204,232,11 164,250,7" />
      <Place x={160} y={254} turn={52}>
        <Shoe />
      </Place>
      <Limb points="238,126,7 246,102,7" />
      <Shape points="208,196 210,160 216,134 230,120 250,124 260,138 254,168 246,202 226,204" />
      <Stroke points="214,146 234,152 258,150|210,166 230,172 254,170|208,184 228,190 250,188" />
      <Limb fill="ink" points="230,196,13 270,222,12 288,260,8" />
      <Place x={294} y={264} turn={-10}>
        <Shoe />
      </Place>
      <Place x={252} y={86} size={1.1} turn={-6}>
        <Head />
      </Place>
      <Place x={336} y={112} size={0.86} turn={6}>
        <Phone on />
      </Place>
      <Limb points="238,140,10 266,178,9 306,156,6" />
      <Place x={306} y={158} turn={42}>
        <GripHand />
      </Place>
    </>
  );
}

export function LinkedDrawing() {
  return (
    <>
      <Stroke points="72,140 78,104 98,74 126,64 146,74 148,94 134,104 120,96 118,76 132,52 166,30 214,18 270,14 320,22 344,44" />
      <Place x={72} y={212} size={0.6}>
        <HomeComputer>
          <SmallBrain x={0} y={0} size={1.05} />
        </HomeComputer>
      </Place>
      <StridingPerson />
    </>
  );
}
