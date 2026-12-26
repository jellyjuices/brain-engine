import type { ReactNode } from "react";
import { GripHand, Head, Shoe } from "./ink-person.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

export function SittingPerson({ hand }: { hand: ReactNode }) {
  return (
    <>
      <Limb points="74,204,8 42,226,7 33,262,5" />
      <Limb fill="ink" points="80,258,10 112,226,11 118,264,7" />
      <Limb points="82,198,7 86,172,7" />
      <Shape points="54,266 50,228 56,200 72,187 92,190 101,208 101,240 98,268 76,272" />
      <Stroke points="53,218 74,223 100,218|52,236 76,241 101,236|53,254 76,258 100,253" />
      <Limb fill="ink" points="76,262,12 130,216,12 147,262,8" />
      <Place x={122} y={266}>
        <Shoe />
      </Place>
      <Place x={150} y={266}>
        <Shoe />
      </Place>
      <Place x={90} y={156} size={1.1} turn={-8}>
        <Head />
      </Place>
      <Place x={32} y={264} turn={170}>
        <GripHand />
      </Place>
      {hand}
      <Limb points="80,206,11 118,196,9 128,152,6" />
    </>
  );
}
