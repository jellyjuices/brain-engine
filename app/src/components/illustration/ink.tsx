import { createContext, useContext, type ReactNode } from "react";
import { closedCurve, limbCurve, openCurve } from "./curve.ts";
import styles from "./ink.module.css";

export const LINE = 4;

interface FilledProps {
  points: string;
  fill?: "ink" | "paper" | "accent";
}

export function Stroke({ points }: { points: string }) {
  return <path className={styles.line} d={openCurve(points)} />;
}

export function Shape({ points, fill = "paper" }: FilledProps) {
  return <path className={styles[fill]} d={closedCurve(points)} />;
}

export function Limb({ points, fill = "paper" }: FilledProps) {
  return <path className={styles[fill]} d={limbCurve(points, fill === "ink")} />;
}

interface DotProps {
  x: number;
  y: number;
  r?: number;
}

export function Dot({ x, y, r = 2.6 }: DotProps) {
  return <circle className={styles.dot} cx={x} cy={y} r={r} />;
}

export interface PlaceProps {
  x?: number;
  y?: number;
  turn?: number;
  size?: number;
  flip?: boolean;
  line?: number;
  steady?: boolean;
  children: ReactNode;
}

const Scale = createContext(1);

function rounded(value: number) {
  return Number(value.toFixed(3));
}

export function Place(props: PlaceProps) {
  const { x = 0, y = 0, turn = 0, size = 1, flip, line = LINE, steady, children } = props;
  const outer = useContext(Scale);
  const own = rounded(steady ? size / outer : size);
  const total = outer * own;
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -own : own} ${own})`}
      strokeWidth={rounded(line / total)}
    >
      <Scale value={total}>{children}</Scale>
    </g>
  );
}
