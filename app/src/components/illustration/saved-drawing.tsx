import { StandingBrain } from "./ink-brain.tsx";
import { GripHand, Head, Shoe } from "./ink-person.tsx";
import { Page } from "./ink-things.tsx";
import { Limb, Place, Shape, Stroke } from "./ink.tsx";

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
      <Place x={262} y={146} turn={-10} size={1.1}>
        <Page tick />
      </Place>
      <Place x={336} y={148} turn={12} size={1.1}>
        <Page tick />
      </Place>
      <Place x={262} y={74} turn={4} size={1.3}>
        <Page tick />
      </Place>
      <StandingBrain x={300} mood="happy" turn={-3} />
      <Place x={14} y={28}>
        <ReachingPerson />
      </Place>
    </>
  );
}
