import { SmallBrain } from "./ink-brain.tsx";
import { HomeComputer, Phone } from "./ink-devices.tsx";
import { GripHand, Head, Shoe } from "./ink-person.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function Plug() {
  return (
    <>
      <Stroke points="20,-7 34,-7|20,7 34,7" />
      <Shape fill="accent" points="-20,-5 -8,-15 20,-16! 21,0 20,16! -8,15 -20,5" />
    </>
  );
}

function PluggingPerson() {
  return (
    <>
      <Limb points="196,138,8 220,170,7 244,168,5" />
      <Limb fill="ink" points="158,198,12 142,232,11 120,262,7" />
      <Place x={118} y={265} turn={8}>
        <Shoe />
      </Place>
      <Limb points="196,130,7 206,108,7" />
      <Shape points="144,196 154,164 174,136 192,124 208,130 212,146 200,172 180,206 160,208" />
      <Stroke points="172,140 190,150 210,150|158,158 178,170 200,170|148,180 168,192 190,190" />
      <Limb fill="ink" points="168,196,13 214,214,12 216,262,8" />
      <Place x={220} y={266}>
        <Shoe />
      </Place>
      <Place x={216} y={96} size={1.1} turn={4}>
        <Head />
      </Place>
      <Limb points="186,142,10 208,184,9 246,178,6" />
      <Place x={246} y={180} turn={86}>
        <GripHand />
      </Place>
    </>
  );
}

export function PlugInDrawing() {
  return (
    <>
      <Stroke points="62,262 70,280 110,285 156,282 178,262 184,240 204,222 228,206 238,174" />
      <Place x={62} y={208} size={0.6}>
        <HomeComputer>
          <SmallBrain x={0} y={0} size={1.05} />
        </HomeComputer>
      </Place>
      <Place x={350} y={168} size={1.2}>
        <Shape points="-46,-18! -34,-20! -34,20! -46,18!" />
        <Phone />
      </Place>
      <Place x={254} y={169}>
        <Plug />
      </Place>
      <PluggingPerson />
    </>
  );
}
