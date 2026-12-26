import { BrainShoe, InkBrain } from "./ink-brain.tsx";
import { GripHand, Head, Shoe } from "./ink-person.tsx";
import { Page } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function Stool() {
  return (
    <>
      <Stroke points="66,258 60,276|138,258 144,276" />
      <Shape points="52,248! 100,246 152,248! 150,260! 100,261 54,260!" />
    </>
  );
}

function ReachingPerson() {
  return (
    <>
      <Limb points="96,118,8 62,136,7 62,168,5" />
      <Place x={58} y={186} turn={-14} size={0.95}>
        <Page tick />
      </Place>
      <Place x={62} y={170} turn={176}>
        <GripHand />
      </Place>
      <Limb fill="ink" points="92,170,11 80,206,9 74,236,7" />
      <Limb points="106,112,7 110,88,7" />
      <Shape points="78,176 80,144 84,118 98,104 118,107 126,122 122,150 118,178 98,182" />
      <Stroke points="82,132 102,137 125,132|80,150 101,155 123,150|78,167 99,171 120,167" />
      <Limb fill="ink" points="104,172,12 114,206,10 114,236,7" />
      <Place x={74} y={238}>
        <Shoe />
      </Place>
      <Place x={116} y={238}>
        <Shoe />
      </Place>
      <Place x={116} y={72} size={1.1} turn={-10}>
        <Head />
      </Place>
      <Limb points="104,124,10 158,120,9 212,72,6" />
      <Place x={216} y={70} turn={60}>
        <GripHand />
      </Place>
    </>
  );
}

export function SavedDrawing() {
  return (
    <>
      <Place x={222} y={106} turn={-14}>
        <Page tick />
      </Place>
      <Place x={312} y={104} turn={12}>
        <Page tick />
      </Place>
      <Place x={248} y={72} turn={4} size={1.2}>
        <Page tick />
      </Place>
      <Limb fill="accent" points="240,244,6 240,268,5" />
      <Limb fill="accent" points="296,244,6 298,268,5" />
      <Place x={238} y={274}>
        <BrainShoe />
      </Place>
      <Place x={298} y={274}>
        <BrainShoe />
      </Place>
      <Place x={268} y={184} size={1.75} turn={-3}>
        <InkBrain mood="happy" />
      </Place>
      <Stool />
      <ReachingPerson />
    </>
  );
}
