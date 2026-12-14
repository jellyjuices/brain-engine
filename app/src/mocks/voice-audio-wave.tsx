import { PEAKS, type Wave } from "./voice-audio-levels.ts";

const WIDTH = 240;
const HEIGHT = 60;
const MID = HEIGHT / 2;
const PER_PEAK = 12;
const SPAN = WIDTH / PEAKS;

function taper(x: number) {
  return Math.sin((Math.PI * x) / WIDTH) ** 0.35;
}

function wavePath({ peaks, offset }: Wave) {
  const points: string[] = [];
  peaks.forEach((peak, i) => {
    const start = (i - 1 + offset) * SPAN;
    for (let s = 0; s <= PER_PEAK; s++) {
      const t = s / PER_PEAK;
      const x = start + t * SPAN;
      if (x < 0 || x > WIDTH) continue;
      const lift = peak.height * (MID - 1) * Math.sin(Math.PI * t) * taper(x);
      points.push(`${x.toFixed(2)} ${(MID - (peak.up ? lift : -lift)).toFixed(2)}`);
    }
  });
  return `M ${points.join(" L ")}`;
}

export function SoundWave({
  wave,
  quiet = false,
  height = "6rem",
}: {
  wave: Wave;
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
        d={wavePath(wave)}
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
