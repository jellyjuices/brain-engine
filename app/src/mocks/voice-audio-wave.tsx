const WIDTH = 240;
const HEIGHT = 60;
const MID = HEIGHT / 2;

function wavePath(levels: number[]) {
  const step = WIDTH / (levels.length - 1);
  const points = levels.map((level, i) => {
    const sign = i % 2 === 0 ? -1 : 1;
    return [i * step, MID + sign * level * (MID - 2)] as const;
  });
  return points.reduce((d, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = points[i - 1]!;
    const cx = (px + x) / 2;
    return `${d} C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`;
  }, "");
}

export function SoundWave({
  levels,
  quiet = false,
  height = "6rem",
}: {
  levels: number[];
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
        d={wavePath(levels)}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
