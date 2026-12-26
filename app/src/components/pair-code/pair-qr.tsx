import { encodeQR } from "qr";
import { copy } from "@/content/index.ts";
import styles from "./pair-code.module.css";

const QUIET_ZONE = 4;

function inkPath(rows: boolean[][]): string {
  return rows.flatMap((row, y) => row.map((ink, x) => (ink ? `M${x} ${y}h1v1h-1z` : ""))).join("");
}

export function PairQr({ code }: { code: string }) {
  const rows = encodeQR(`${window.location.origin}/pair#${code}`, "raw", { border: QUIET_ZONE });
  const side = rows.length;
  return (
    <svg
      role="img"
      aria-label={copy.devices.qr}
      viewBox={`0 0 ${side} ${side}`}
      shapeRendering="crispEdges"
      className={styles.qr}
    >
      <rect width={side} height={side} className={styles.qrPaper} />
      <path d={inkPath(rows)} className={styles.qrInk} />
    </svg>
  );
}
