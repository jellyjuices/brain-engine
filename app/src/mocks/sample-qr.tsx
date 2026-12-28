import styles from "./setup-mock.module.css";

const SIZE = 29;
const QUIET = 3;
const CORNER = 7;

function cornerDark(x: number, y: number): boolean {
  const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3));
  return ring === 3 || ring <= 1;
}

function isDark(x: number, y: number): boolean {
  const far = SIZE - CORNER;
  const nearX = x >= far ? x - far : x;
  const nearY = y >= far ? y - far : y;
  const inCorner = nearX < CORNER && nearY < CORNER && !(x >= far && y >= far);
  if (inCorner) return cornerDark(nearX, nearY);
  const besideCorner = nearX <= CORNER && nearY <= CORNER && (x <= CORNER || y <= CORNER);
  return !besideCorner && (x * 7 + y * 13 + x * y * 3 + (x ^ y) * 5) % 11 < 5;
}

const CELLS = Array.from({ length: SIZE * SIZE }, (_, i) => [i % SIZE, Math.floor(i / SIZE)])
  .filter(([x, y]) => isDark(x!, y!))
  .map(([x, y]) => `M${x} ${y}h1v1h-1z`)
  .join("");

export function SampleQr() {
  const edge = SIZE + QUIET * 2;
  return (
    <svg
      className={styles.qr}
      viewBox={`${-QUIET} ${-QUIET} ${edge} ${edge}`}
      role="img"
      aria-label="QR to pair a device"
      shapeRendering="crispEdges"
    >
      <path d={CELLS} />
    </svg>
  );
}
