import { encodeQR } from "qr";
import { PAIR_WORDS } from "./pairing-data.ts";
import styles from "./pairing-code.module.css";

const QUIET = 4;

function inkPath(rows: boolean[][]): string {
  return rows.flatMap((row, y) => row.map((ink, x) => (ink ? `M${x} ${y}h1v1h-1z` : ""))).join("");
}

export function PairingQr({ host, code }: { host: string; code: string }) {
  const address = `https://${host}/pair#${code.replace(" ", "")}`;
  const rows = encodeQR(address, "raw", { border: QUIET });
  const side = rows.length;
  return (
    <svg
      role="img"
      aria-label={PAIR_WORDS.qr}
      viewBox={`0 0 ${side} ${side}`}
      shapeRendering="crispEdges"
      className={styles.qr}
    >
      <rect width={side} height={side} className={styles.qrPaper} />
      <path d={inkPath(rows)} className={styles.qrInk} />
    </svg>
  );
}
