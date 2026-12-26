import { StandingBrain } from "./ink-brain.tsx";
import { Phone } from "./ink-devices.tsx";
import { GripHand, Head, Shoe } from "./ink-person.tsx";
import { House } from "./ink-things.tsx";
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
      <Place x={76} y={276} size={0.96}>
        <House />
      </Place>
      <Stroke points="139,256 156,284 196,286 216,262 222,236 242,214 262,174" />
      <StandingBrain x={74} mood="happy" />
      <Place x={362} y={186} size={0.98}>
        <Shape points="-46,-36! -34,-38! -34,2! -46,0!" />
        <Phone />
      </Place>
      <Place x={28}>
        <Place x={254} y={169}>
          <Plug />
        </Place>
        <PluggingPerson />
      </Place>
    </>
  );
}
