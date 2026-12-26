import { BrainHand, BrainLegs, InkBrain } from "./ink-brain.tsx";
import { Computer } from "./ink-devices.tsx";
import { HelperHead } from "./ink-helper.tsx";
import { GripHand } from "./ink-person.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

function SleepingHelper() {
  return (
    <>
      <Limb fill="ink" points="176,116,6 204,118,6 210,146,4" />
      <Limb fill="ink" points="172,118,6 192,126,6 192,158,4" />
      <Shape fill="ink" points="203,153! 204,145 212,144 222,152!" />
      <Shape fill="ink" points="185,165! 186,157 194,156 204,164!" />
      <Shape points="104,124 108,104 132,98 164,100 180,108 182,124 144,127" />
      <Stroke points="168,101 172,112 168,125" />
      <Place x={90} y={94} turn={-24} size={1.16}>
        <HelperHead asleep />
      </Place>
      <Limb points="122,112,7 128,140,6 122,164,5" />
      <Place x={121} y={166} turn={184} size={0.9}>
        <GripHand />
      </Place>
      <Stroke points="128,56! 144,54! 130,72! 146,70!|158,24! 180,21! 161,46! 184,43!" />
    </>
  );
}

function PokingBrain() {
  return (
    <>
      <BrainLegs x={314} flip />
      <Limb fill="accent" points="268,194,5 246,188,5 226,174,4" />
      <Place x={225} y={173} turn={-58}>
        <Shape fill="accent" points="-5,2 -8,-4 -4,-9 -2,-17 2,-17 3,-9 7,-5 5,2" />
      </Place>
      <Place x={312} y={204} size={1.18} turn={4} flip>
        <InkBrain mood="curious" />
      </Place>
      <Limb fill="accent" points="362,212,5 376,232,5 360,244,4" />
      <Place x={362} y={243} turn={-80}>
        <BrainHand />
      </Place>
    </>
  );
}

export function AsleepDrawing() {
  return (
    <>
      <Place x={128} y={189} size={0.84}>
        <Computer />
      </Place>
      <SleepingHelper />
      <PokingBrain />
    </>
  );
}
