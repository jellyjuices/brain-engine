const WIDTH = 240;
const HEIGHT = 60;
const MID = HEIGHT / 2;
const SAMPLES = 160;
const CYCLES = 9;

function envelope(levels: number[], at: number) {
  const pos = at * (levels.length - 1);
  const i = Math.floor(pos);
  const a = levels[i] ?? 0;
  const b = levels[i + 1] ?? a;
  return a + (b - a) * (pos - i);
}

function wavePath(levels: number[], phase: number) {
  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const at = i / SAMPLES;
    const taper = Math.sin(Math.PI * at);
    const amp = envelope(levels, at) * taper * (MID - 2);
    const y = MID - amp * Math.sin(at * CYCLES * Math.PI * 2 + phase);
    return `${(at * WIDTH).toFixed(2)} ${y.toFixed(2)}`;
  });
  return `M ${points.join(" L ")}`;
}

export function SoundWave({
  levels,
  phase = 0,
  quiet = false,
  height = "6rem",
}: {
  levels: number[];
  phase?: number;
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
        d={wavePath(levels, phase)}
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
