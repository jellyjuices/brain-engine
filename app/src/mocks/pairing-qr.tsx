import clsx from "clsx";
import { PAIR_WORDS } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

const SIZE = 29;
const QUIET = 3;
const CORNERS = [
  [3, 3],
  [SIZE - 4, 3],
  [3, SIZE - 4],
] as const;

function cornerInk(x: number, y: number): boolean | null {
  for (const [cx, cy] of CORNERS) {
    const away = Math.max(Math.abs(x - cx), Math.abs(y - cy));
    if (away <= 4) return away === 3 || away <= 1;
  }
  return null;
}

function sampleInk(seed: string, x: number, y: number): boolean {
  let mix = x * 7919 + y * 104729;
  for (const letter of seed) mix = Math.imul(mix ^ letter.charCodeAt(0), 16777619);
  return ((mix >>> 15) & 1) === 1;
}

function samplePath(seed: string): string {
  let path = "";
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++)
      if (cornerInk(x, y) ?? sampleInk(seed, x, y)) path += `M${x} ${y}h1v1h-1z`;
  return path;
}

export function PairingQr({ code, ended }: { code: string; ended: boolean }) {
  const side = SIZE + QUIET * 2;
  return (
    <svg
      role="img"
      aria-label={ended ? PAIR_WORDS.ended : PAIR_WORDS.qr}
      viewBox={`${-QUIET} ${-QUIET} ${side} ${side}`}
      shapeRendering="crispEdges"
      className={styles.qr}
    >
      <rect x={-QUIET} y={-QUIET} width={side} height={side} className={styles.qrPaper} />
      <path d={samplePath(code)} className={clsx(styles.qrInk, ended && styles.isEnded)} />
    </svg>
  );
}
