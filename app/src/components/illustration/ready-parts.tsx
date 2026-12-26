import { Laptop, Phone } from "./ink-devices.tsx";
import { HelperOnCloud, StandingHelper } from "./ink-helper.tsx";
import { OpenHand } from "./ink-person.tsx";
import { Page } from "./ink-things.tsx";
import { Limb, Place, Stroke } from "./ink.tsx";

export function SavedAnswers() {
  return (
    <>
      <Stroke points="122,92 160,102 200,105 240,102 278,92" />
      <Place x={157} y={116} size={0.6} turn={5}>
        <Page tick />
      </Place>
      <Place x={200} y={119} size={0.6} turn={-2}>
        <Page tick />
      </Place>
      <Place x={243} y={116} size={0.6} turn={-7}>
        <Page tick />
      </Place>
    </>
  );
}

export function HelperInside() {
  return (
    <Place x={262} y={274} size={0.84}>
      <StandingHelper />
      <Limb points="9,-60,6 30,-58,5 38,-78,4" />
      <Place x={39} y={-79} size={0.9} turn={14}>
        <OpenHand />
      </Place>
      <Limb points="-9,-60,6 -28,-50,5 -20,-36,4" />
    </Place>
  );
}

export function HelperOutside() {
  return (
    <Place x={350} y={96} size={0.62}>
      <HelperOnCloud>
        <Limb points="-10,-34,6 -36,-32,5 -50,-54,4" />
        <Place x={-51} y={-56} turn={-16}>
          <OpenHand />
        </Place>
      </HelperOnCloud>
    </Place>
  );
}

export function LinkedDevices() {
  return (
    <>
      <Stroke points="92,216 78,206 60,212 44,226|308,226 322,216 340,222 352,240" />
      <Place x={40} y={232} size={0.52} turn={-4}>
        <Phone on />
      </Place>
      <Place x={350} y={274} size={0.78}>
        <Laptop />
      </Place>
    </>
  );
}
