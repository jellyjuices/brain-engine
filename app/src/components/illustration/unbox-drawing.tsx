import { Collar, HelperHead } from "./ink-helper.tsx";
import { GripHand, Head, OpenHand, Shoe } from "./ink-person.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function PoppingHelper() {
  return (
    <>
      <Place x={262} y={76} size={1.2} turn={7}>
        <HelperHead />
      </Place>
      <Shape points="238,220 239,154 249,138 275,138 285,154 288,220" />
      <Place x={262} y={-40} size={1}>
        <Collar y={180} />
      </Place>
      <Stroke points="239,180 262,184 286,180" />
      <Limb points="252,160,8 216,158,7 194,126,5" />
      <Place x={193} y={124} turn={-20}>
        <OpenHand />
      </Place>
      <Limb points="274,160,8 312,156,7 334,122,5" />
      <Place x={335} y={120} turn={22}>
        <OpenHand />
      </Place>
    </>
  );
}

function OpenBox() {
  return (
    <>
      <Shape points="186,196! 262,194 340,196! 334,276! 262,278 192,276!" />
      <Shape fill="accent" points="340,196! 372,176 388,180! 372,208 336,226!" />
      <Shape fill="accent" points="186,196! 164,178 148,182! 162,210 190,226!" />
      <Stroke points="212,246 232,246|212,258 224,258" />
    </>
  );
}

function OpeningPerson() {
  return (
    <>
      <Limb fill="ink" points="62,228,11 44,264,10 18,268,6" />
      <Limb points="86,152,7 94,128,7" />
      <Shape points="46,232 46,196 58,160 74,146 96,150 104,164 98,196 92,234 68,238" />
      <Stroke points="55,174 78,180 102,176|48,194 74,200 99,196|46,214 70,220 95,216" />
      <Limb fill="ink" points="70,230,13 116,218,12 118,262,8" />
      <Place x={14} y={266} turn={62}>
        <Shoe />
      </Place>
      <Place x={122} y={266}>
        <Shoe />
      </Place>
      <Place x={102} y={114} size={1.1} turn={-4}>
        <Head />
      </Place>
      <Limb points="82,166,10 116,190,9 150,182,6" />
      <Place x={150} y={182} turn={80}>
        <GripHand />
      </Place>
    </>
  );
}

export function UnboxDrawing() {
  return (
    <>
      <PoppingHelper />
      <OpenBox />
      <OpeningPerson />
    </>
  );
}
