import { contrastPairs, primitiveNames } from "./index.ts";
import { ratio } from "./contrast.ts";
import { hexOf, type Mode } from "./resolve.ts";
import { colourVars, type Accent, type Look } from "./look.ts";

export type Failure = { mode: Mode; label: string; ratio: number; min: number };

const MODES: Mode[] = ["dark", "light"];
const CHROMA_STEP = 0.05;

export function withLookColours<T>(look: Look, run: () => T): T {
  const vars = Object.entries(colourVars(look)).map(
    ([name, hex]) => [name.replace(/^--/, ""), hex] as const,
  );
  const saved = vars.map(([name]) => [name, primitiveNames[name]!] as const);
  for (const [name, hex] of vars) primitiveNames[name] = hex;
  try {
    return run();
  } finally {
    for (const [name, hex] of saved) primitiveNames[name] = hex;
  }
}

function pairFailures(mode: Mode): Failure[] {
  return contrastPairs.flatMap((pair) => {
    const value = ratio(hexOf([...pair.bg, pair.fg], mode), hexOf(pair.bg, mode));
    return value >= pair.min ? [] : [{ mode, label: pair.label, ratio: value, min: pair.min }];
  });
}

export function lookFailures(look: Look): Failure[] {
  return withLookColours(look, () => MODES.flatMap(pairFailures));
}

export function guardAccent(look: Look): Accent | undefined {
  if (!look.accent) return undefined;
  let chroma = look.accent.chroma;
  while (chroma > 0 && lookFailures({ ...look, accent: { ...look.accent, chroma } }).length)
    chroma = Math.max(0, +(chroma - CHROMA_STEP).toFixed(3));
  return { ...look.accent, chroma };
}

export function guardLook(look: Look): Look {
  return { ...look, accent: guardAccent(look) };
}
