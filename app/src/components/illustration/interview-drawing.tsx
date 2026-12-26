import { BrainHand, BrainShoe, InkBrain } from "./ink-brain.tsx";
import { Head, OpenHand, Shoe } from "./ink-person.tsx";
import { Dot, Limb, Place, Shape, Stroke } from "./ink.tsx";

function Armchair() {
  return (
    <>
      <Stroke points="42,258 38,276|128,258 132,276" />
      <Shape points="30,140 44,128 62,136 70,190 76,226 132,228 134,262! 34,262! 28,200" />
    </>
  );
}

function AnsweringPerson() {
  return (
    <>
      <Limb fill="ink" points="86,214,12 140,206,12 146,262,8" />
      <Limb points="82,146,7 88,122,7" />
      <Shape points="62,222 58,184 62,152 76,138 94,142 104,158 106,190 104,222 82,226" />
      <Stroke points="59,168 82,173 105,168|59,186 82,191 106,186|61,204 82,208 105,204" />
      <Limb fill="ink" points="84,216,13 142,196,13 172,240,8" />
      <Place x={148} y={265}>
        <Shoe />
      </Place>
      <Place x={178} y={240} turn={-28}>
        <Shoe />
      </Place>
      <Place x={92} y={106} size={1.1} turn={-4}>
        <Head />
      </Place>
      <Place x={156} y={146} turn={34}>
        <OpenHand />
      </Place>
      <Limb points="80,158,10 116,182,9 152,150,6" />
    </>
  );
}

function AskingBrain() {
  return (
    <>
      <Stroke points="282,232 272,276|326,232 338,276|278,256 332,256" />
      <Limb fill="accent" points="290,208,5 268,226,5 262,250,4" />
      <Limb fill="accent" points="312,210,5 292,232,5 290,254,4" />
      <Place x={260} y={256} flip>
        <BrainShoe />
      </Place>
      <Place x={288} y={260} flip>
        <BrainShoe />
      </Place>
      <Shape fill="ink" points="272,222! 304,220 338,222! 336,232! 304,234 274,232!" />
      <Place x={306} y={178} size={1.12} flip>
        <InkBrain mood="curious" />
      </Place>
      <Limb fill="accent" points="256,186,5 236,196,5 226,180,4" />
      <Place x={225} y={178} turn={-24}>
        <BrainHand />
      </Place>
    </>
  );
}

export function InterviewDrawing() {
  return (
    <>
      <Shape points="170,38 176,22 212,17 248,21 256,38 256,68 248,84 240,87 254,112! 220,89 178,86 170,70" />
      <Stroke points="201,42 206,34 217,33 223,41 219,50 212,55 212,62" />
      <Dot x={212} y={73} r={3.4} />
      <Shape points="338,28! 330,44 338,62 356,66 366,60! 360,80 338,86 316,74 310,52 320,34" />
      <Dot x={290} y={36} r={2.4} />
      <Dot x={380} y={104} r={2.4} />
      <Dot x={132} y={56} r={2.4} />
      <Armchair />
      <AnsweringPerson />
      <AskingBrain />
    </>
  );
}
