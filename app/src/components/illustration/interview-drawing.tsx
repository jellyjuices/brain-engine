import { Brain, BrainArm, BrainShoe } from "./ink-brain.tsx";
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
        <Head talks />
      </Place>
      <Place x={156} y={146} turn={34}>
        <OpenHand />
      </Place>
      <Limb points="80,158,10 116,182,9 152,150,6" />
    </>
  );
}

function ListeningBrain() {
  return (
    <>
      <Stroke points="282,232 272,276|326,232 338,276|278,256 332,256" />
      <Limb fill="accent" points="290,208,5 268,226,5 262,250,4" />
      <Limb fill="accent" points="312,210,5 292,232,5 290,254,4" />
      <BrainShoe x={260} y={256} flip />
      <BrainShoe x={288} y={260} flip />
      <Shape fill="ink" points="272,222! 304,220 338,222! 336,232! 304,234 274,232!" />
      <Brain x={306} y={177} mood="hope" turn={-4} />
      <BrainArm points="256,186 236,196 226,179" turn={-24} />
    </>
  );
}

export function InterviewDrawing() {
  return (
    <>
      <Shape points="162,38 168,22 206,17 244,21 252,38 252,66 244,82 204,87 178,86 142,108! 160,78 161,60" />
      <Stroke points="182,43 206,41 232,43|182,61 204,59 220,61" />
      <Shape points="338,28! 330,44 338,62 356,66 366,60! 360,80 338,86 316,74 310,52 320,34" />
      <Dot x={290} y={36} r={2.4} />
      <Dot x={380} y={104} r={2.4} />
      <Dot x={132} y={56} r={2.4} />
      <Armchair />
      <AnsweringPerson />
      <ListeningBrain />
    </>
  );
}
