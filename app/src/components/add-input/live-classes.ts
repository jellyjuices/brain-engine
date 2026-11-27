import styles from "./add-input.module.css";
import type { MarkClasses } from "@/lib/platform/live-render.ts";

export const LIVE_CLASSES: MarkClasses = {
  mark: styles.liveMark!,
  bold: styles.liveBold!,
  italic: styles.liveItalic!,
  mention: styles.liveMention!,
  bullet: styles.liveBullet!,
  heading: styles.liveHeading!,
  todo: styles.liveTodo!,
  done: styles.liveDone!,
};
