import type { ComponentType } from "react";
import { AsleepDrawing } from "./asleep-drawing.tsx";
import { ChooseDrawing } from "./choose-drawing.tsx";
import { FarHelperDrawing, WaitingHelperDrawing } from "./far-helper-drawing.tsx";
import { HomeHelperDrawing } from "./home-helper-drawing.tsx";
import { LINE } from "./ink.tsx";
import { InterviewDrawing } from "./interview-drawing.tsx";
import { LinkDrawing } from "./link-drawing.tsx";
import { LinkedDrawing } from "./linked-drawing.tsx";
import { MeetDrawing } from "./meet-drawing.tsx";
import { MovedInDrawing } from "./moved-in-drawing.tsx";
import { OnlineDrawing } from "./online-drawing.tsx";
import { PlugInDrawing } from "./plug-in-drawing.tsx";
import { ReadyDrawing, type ReadyDrawingProps } from "./ready-drawing.tsx";
import { SavedDrawing } from "./saved-drawing.tsx";
import { UnboxDrawing } from "./unbox-drawing.tsx";
import styles from "./home-scene.module.css";

export type HomeMoment =
  | "movedIn"
  | "meetHelper"
  | "chooseHelper"
  | "newHelper"
  | "asleepHelper"
  | "homeHelper"
  | "farHelper"
  | "waitingHelper"
  | "interview"
  | "answersSaved"
  | "linkDevices"
  | "plugIn"
  | "deviceLinked"
  | "online"
  | "ready";

const DRAWINGS: Record<HomeMoment, ComponentType<ReadyDrawingProps>> = {
  movedIn: MovedInDrawing,
  meetHelper: MeetDrawing,
  chooseHelper: ChooseDrawing,
  newHelper: UnboxDrawing,
  asleepHelper: AsleepDrawing,
  homeHelper: HomeHelperDrawing,
  farHelper: FarHelperDrawing,
  waitingHelper: WaitingHelperDrawing,
  interview: InterviewDrawing,
  answersSaved: SavedDrawing,
  linkDevices: LinkDrawing,
  plugIn: PlugInDrawing,
  deviceLinked: LinkedDrawing,
  online: OnlineDrawing,
  ready: ReadyDrawing,
};

export interface HomeSceneProps extends ReadyDrawingProps {
  moment: HomeMoment;
}

export function HomeScene({ moment, ...parts }: HomeSceneProps) {
  const Drawing = DRAWINGS[moment];
  return (
    <svg className={styles.scene} viewBox="0 0 400 300" strokeWidth={LINE} aria-hidden="true">
      <Drawing {...parts} />
    </svg>
  );
}
