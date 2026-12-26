import { CheeringBrain } from "./ink-brain.tsx";
import { House } from "./ink-things.tsx";
import { Place } from "./ink.tsx";
import { HelperInside, HelperOutside, LinkedDevices, SavedAnswers } from "./ready-parts.tsx";

export interface ReadyDrawingProps {
  helper?: "home" | "away";
  answers?: boolean;
  devices?: boolean;
}

export function ReadyDrawing({ helper, answers, devices }: ReadyDrawingProps) {
  return (
    <>
      {helper === "away" && <HelperOutside />}
      {devices && <LinkedDevices />}
      <Place x={200} y={276} size={1.68}>
        <House />
      </Place>
      {answers && <SavedAnswers />}
      {helper === "home" && <HelperInside />}
      <CheeringBrain x={helper === "home" ? 158 : 200} />
    </>
  );
}
