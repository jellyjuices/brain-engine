import { BrainHand, BrainShoe, InkBrain } from "./ink-brain.tsx";
import { House } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function Globe() {
  return (
    <>
      <Shape points="200,142 249,162 270,211 250,262 200,283 150,263 129,212 151,162" />
      <Stroke points="200,142 200,283|130,212 200,216 270,211" />
      <Stroke points="200,142 170,170 162,212 171,256 200,283 230,255 238,212 230,170 200,142" />
      <Stroke points="146,168 200,178 254,167|147,259 200,250 253,258" />
    </>
  );
}

function OpenHouse() {
  return (
    <>
      <Place x={200} y={150} size={0.94}>
        <House />
      </Place>
      <Shape fill="ink" points="164,149! 163,96 170,80 200,75 230,80 237,96 236,149!" />
      <Shape points="237,149! 237,82! 268,92! 268,160!" />
      <Stroke points="258,124 258,128" />
      <Limb fill="accent" points="190,136,4 189,150,3.6" />
      <Limb fill="accent" points="210,136,4 212,150,3.6" />
      <Place x={188} y={154} size={0.8} flip>
        <BrainShoe />
      </Place>
      <Place x={213} y={154} size={0.8}>
        <BrainShoe />
      </Place>
      <Limb fill="accent" points="176,114,4 150,114,4 140,92,3.4" />
      <Place x={140} y={91} turn={-10} size={0.95}>
        <BrainHand />
      </Place>
      <Place x={200} y={118} size={0.64} turn={-3} line={3}>
        <InkBrain mood="happy" />
      </Place>
    </>
  );
}

export function OnlineDrawing() {
  return (
    <>
      <Stroke points="104,40 90,68 92,98|78,22 58,64 62,110" />
      <Stroke points="298,40 312,68 310,98|324,22 344,64 340,110" />
      <Globe />
      <OpenHouse />
    </>
  );
}
