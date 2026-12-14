const WIDTH = 240;
const HEIGHT = 60;
const MID = HEIGHT / 2;
const SAMPLES = 200;
const LOBES = 14;
const PATTERN = [0.35, 0.8, 0.5, 1, 0.65, 0.9, 0.4, 1, 0.55, 0.85, 0.45, 0.95, 0.6, 0.3];

function lobeHeight(k: number, tick: number) {
  const shape = PATTERN[k % PATTERN.length]!;
  const jitter = 0.7 + 0.3 * Math.sin(tick * 0.9 + k * 1.7);
  return shape * jitter;
}

function wavePath(level: number, tick: number) {
  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const at = i / SAMPLES;
    const k = Math.min(LOBES - 1, Math.floor(at * LOBES));
    const taper = Math.sin(Math.PI * at) ** 0.5;
    const amp = level * lobeHeight(k, tick) * taper * (MID - 2);
    const y = MID - amp * Math.sin(at * LOBES * Math.PI);
    return `${(at * WIDTH).toFixed(2)} ${y.toFixed(2)}`;
  });
  return `M ${points.join(" L ")}`;
}

export function SoundWave({
  level,
  tick = 0,
  quiet = false,
  height = "6rem",
}: {
  level: number;
  tick?: number;
  quiet?: boolean;
  height?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        width: "100%",
        height,
        overflow: "visible",
        opacity: quiet ? 0.4 : 1,
        transition: "opacity var(--motion-fast)",
      }}
    >
      <path
        d={wavePath(level, tick)}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
