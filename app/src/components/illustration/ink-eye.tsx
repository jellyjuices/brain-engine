import clsx from "clsx";
import styles from "./ink-eye.module.css";

export interface EyeProps {
  x: number;
  y: number;
  r?: number;
  onInk?: boolean;
}

export function Eye({ x, y, r = 2.6, onInk }: EyeProps) {
  return <circle className={clsx(styles.eye, onInk && styles.isOnInk)} cx={x} cy={y} r={r} />;
}
