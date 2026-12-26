import { CheeringBrain } from "./ink-brain.tsx";
import { Shape, Stroke } from "./ink.tsx";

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

export function OnlineDrawing() {
  return (
    <>
      <Stroke points="100,44 86,72 90,104|72,26 52,70 58,118" />
      <Stroke points="302,44 316,72 312,104|330,26 350,70 344,118" />
      <Globe />
      <CheeringBrain x={200} base={148} />
    </>
  );
}
