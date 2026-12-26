import { BrainHand, BrainShoe, InkBrain } from "./ink-brain.tsx";
import { HelperHead } from "./ink-helper.tsx";
import { GripHand } from "./ink-person.tsx";
import { Dot, Limb, Place, Shape, Stroke } from "./ink.tsx";

function Bench() {
  return (
    <>
      <Stroke points="66,236 58,276|342,236 350,276" />
      <Shape points="36,226! 200,223 364,226! 362,239! 200,241 38,239!" />
    </>
  );
}

function SeatedBrain() {
  return (
    <>
      <Limb fill="accent" points="104,222,5 104,244,5 98,262,4" />
      <Limb fill="accent" points="142,222,5 142,244,5 146,262,4" />
      <Place x={97} y={267} turn={8} flip>
        <BrainShoe />
      </Place>
      <Place x={147} y={267} turn={-8}>
        <BrainShoe />
      </Place>
      <Place x={122} y={176} size={1.24} turn={5}>
        <InkBrain mood="happy" />
      </Place>
      <Limb fill="accent" points="62,184,5 46,204,5 52,222,4" />
      <Place x={52} y={221} turn={150}>
        <BrainHand />
      </Place>
    </>
  );
}

function ReadingHelper() {
  return (
    <>
      <Limb fill="ink" points="282,222,8 252,222,7 248,264,5" />
      <Limb fill="ink" points="294,222,8 268,226,7 266,264,5" />
      <Shape fill="ink" points="230,272! 233,263 246,261 254,272!" />
      <Shape fill="ink" points="248,274! 251,265 264,263 272,274!" />
      <Place x={284} y={96} turn={-8} size={1.28}>
        <HelperHead />
      </Place>
      <Shape points="266,226 266,176 276,156 298,156 310,176 311,226 288,230" />
      <Shape points="273,160 274,146 286,143 298,145 299,160" />
      <Stroke points="274,156 286,158 299,156|267,212 288,216 311,212" />
    </>
  );
}

function Journal() {
  return (
    <>
      <Limb points="274,178,7 254,196,6 236,192,5" />
      <Shape fill="accent" points="180,160! 210,168 240,158! 243,204! 212,214 183,206!" />
      <Shape points="185,154! 200,154 211,163 224,153 238,152! 240,196! 224,197 212,206 200,199 187,199!" />
      <Stroke points="211,163 212,206|193,167 203,168|193,177 203,178|193,187 203,188|220,167 231,165|221,177 232,175" />
      <Limb points="292,178,8 282,206,7 242,202,5" />
      <Place x={246} y={204} turn={-76} size={0.95}>
        <GripHand />
      </Place>
    </>
  );
}

export function MeetDrawing() {
  return (
    <>
      <Shape points="148,46 153,30 182,26 212,29 220,44 221,66 216,78 236,92! 204,88 176,88 153,84 148,70" />
      <Stroke points="174,46 178,38 188,37 194,44 190,52 184,57 184,63" />
      <Dot x={184} y={74} r={3.2} />
      <Bench />
      <SeatedBrain />
      <ReadingHelper />
      <Journal />
    </>
  );
}
