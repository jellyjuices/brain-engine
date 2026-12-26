import { BrainArm, StandingBrain } from "./ink-brain.tsx";
import { HelperOnCloud } from "./ink-helper.tsx";
import { GripHand } from "./ink-person.tsx";
import { Can, House } from "./ink-things.tsx";
import { Dot, Limb, Place, Stroke } from "./ink.tsx";

function HelperWithCan({ talks }: { talks?: boolean }) {
  return (
    <>
      <Dot x={394} y={40} r={2.4} />
      <Dot x={256} y={30} r={2.4} />
      <Dot x={226} y={66} r={2.4} />
      <Place x={320} y={152} size={1.02}>
        <HelperOnCloud talks={talks}>
          <Place x={-54} y={-68} turn={64}>
            <Can />
          </Place>
          <Limb points="-10,-32,6 -34,-28,6 -45,-58,5" />
          <Place x={-46} y={-58} turn={-14} size={0.95}>
            <GripHand />
          </Place>
        </HelperOnCloud>
      </Place>
    </>
  );
}

function BrainWithCan() {
  return (
    <>
      <Place x={92} y={276} size={1.08}>
        <House />
      </Place>
      <StandingBrain x={106} mood="happy" turn={-6} />
      <Place x={180} y={206} turn={72}>
        <Can />
      </Place>
      <BrainArm points="146,226 166,238 177,223" turn={16} />
    </>
  );
}

export function FarHelperDrawing() {
  return (
    <>
      <Stroke points="192,203 212,204 230,190 230,170 216,163 206,174 214,188 230,186 238,160 240,120 254,94" />
      <BrainWithCan />
      <HelperWithCan talks />
    </>
  );
}

export function WaitingHelperDrawing() {
  return (
    <>
      <Stroke points="192,203 208,212 214,236 204,256 214,270 236,268 246,274|256,96 240,106 236,124 246,136 238,150" />
      <BrainWithCan />
      <HelperWithCan />
    </>
  );
}
