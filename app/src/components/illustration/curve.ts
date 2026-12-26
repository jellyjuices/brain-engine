interface Knot {
  x: number;
  y: number;
  r: number;
  corner: boolean;
}

const LIMB_STEPS = 3;

function knots(text: string): Knot[] {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => {
      const [x = 0, y = 0, r = 0] = word.replace("!", "").split(",").map(Number);
      return { x, y, r, corner: word.endsWith("!") };
    });
}

function gap(a: Knot, b: Knot): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

interface Slope {
  x: number;
  y: number;
}

function slope(before: Knot, at: Knot, after: Knot): Slope {
  const length = gap(before, at) + gap(at, after);
  if (at.corner || length === 0) return { x: 0, y: 0 };
  return { x: (after.x - before.x) / length, y: (after.y - before.y) / length };
}

function endSlope(end: Knot, next: Knot, inner: Slope, sign: number): Slope {
  const length = gap(end, next) || 1;
  if (end.corner) return { x: 0, y: 0 };
  return {
    x: (1.5 * sign * (next.x - end.x)) / length - inner.x / 2,
    y: (1.5 * sign * (next.y - end.y)) / length - inner.y / 2,
  };
}

function slopes(all: Knot[], closed: boolean): Slope[] {
  const count = all.length;
  const inner = all.map((knot, index) =>
    slope(all[(index + count - 1) % count]!, knot, all[(index + 1) % count]!),
  );
  if (closed) return inner;
  const flat = { x: 0, y: 0 };
  if (count === 2) return [flat, flat];
  inner[0] = endSlope(all[0]!, all[1]!, inner[1]!, 1);
  inner[count - 1] = endSlope(all[count - 1]!, all[count - 2]!, inner[count - 2]!, -1);
  return inner;
}

function show(x: number, y: number): string {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function through(all: Knot[], closed: boolean): string {
  const count = all.length;
  const leans = slopes(all, closed);
  const parts = [`M${show(all[0]!.x, all[0]!.y)}`];
  for (let index = 0; index < (closed ? count : count - 1); index += 1) {
    const after = (index + 1) % count;
    const [from, to, out, into] = [all[index]!, all[after]!, leans[index]!, leans[after]!];
    const reach = gap(from, to) / 3;
    const first = show(from.x + out.x * reach, from.y + out.y * reach);
    const second = show(to.x - into.x * reach, to.y - into.y * reach);
    parts.push(`C${first} ${second} ${show(to.x, to.y)}`);
  }
  return parts.join("") + (closed ? "Z" : "");
}

export function openCurve(text: string): string {
  return text
    .split("|")
    .map((stroke) => through(knots(stroke), false))
    .join("");
}

export function closedCurve(text: string): string {
  return through(knots(text), true);
}

function between(all: Knot[], leans: Slope[], index: number, t: number): Knot {
  const [from, to, out, into] = [all[index]!, all[index + 1]!, leans[index]!, leans[index + 1]!];
  const reach = gap(from, to);
  const a = 2 * t ** 3 - 3 * t ** 2 + 1;
  const b = (t ** 3 - 2 * t ** 2 + t) * reach;
  const c = -2 * t ** 3 + 3 * t ** 2;
  const d = (t ** 3 - t ** 2) * reach;
  return {
    x: a * from.x + b * out.x + c * to.x + d * into.x,
    y: a * from.y + b * out.y + c * to.y + d * into.y,
    r: from.r + (to.r - from.r) * t,
    corner: false,
  };
}

function capOf(last: Knot, tip: Knot): Knot {
  const run = gap(last, tip) || 1;
  return {
    ...tip,
    x: tip.x + ((tip.x - last.x) * tip.r) / run,
    y: tip.y + ((tip.y - last.y) * tip.r) / run,
  };
}

function sideOf(middle: Knot[], sign: number): Knot[] {
  return middle.map((knot, index) => {
    const back = middle[index - 1] ?? knot;
    const next = middle[index + 1] ?? knot;
    const length = gap(back, next) || 1;
    return {
      ...knot,
      x: knot.x - (sign * (next.y - back.y) * knot.r) / length,
      y: knot.y + (sign * (next.x - back.x) * knot.r) / length,
    };
  });
}

export function limbCurve(text: string, closed = false): string {
  const spine = knots(text);
  const leans = slopes(spine, false);
  const middle: Knot[] = [];
  for (let index = 0; index < spine.length - 1; index += 1)
    for (let step = 0; step < LIMB_STEPS; step += 1)
      middle.push(between(spine, leans, index, step / LIMB_STEPS));
  middle.push(spine.at(-1)!);
  const tip = capOf(middle.at(-2)!, middle.at(-1)!);
  const root = capOf(middle[1]!, middle[0]!);
  const edge = [...sideOf(middle, 1), tip, ...sideOf(middle, -1).reverse()];
  return through(closed ? [root, ...edge] : edge, closed);
}
