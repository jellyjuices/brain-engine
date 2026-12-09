import { contrastPairs } from "../tokens/index.ts";
import { ratio } from "../tokens/contrast.ts";
import { hexOf, type Mode } from "../tokens/resolve.ts";
import { checkMix, combos } from "../tokens/mix-check.ts";
import { LOOKS } from "../tokens/look.ts";
import { withLookColours } from "../tokens/look-guard.ts";

type Pair = (typeof contrastPairs)[number];
type Mix = ReturnType<typeof checkMix>[number];

const MODES = ["dark", "light"] as const;
const SHOW_ALL = process.argv.includes("--all");
const MIX_COMBOS = [...combos(1), ...combos(2), ...combos(3)];

let failed = 0;
let mixChecks = 0;
let mixWorst = Infinity;

function pairPasses(p: Pair, mode: Mode) {
  const r = ratio(hexOf([...p.bg, p.fg], mode), hexOf(p.bg, mode));
  const ok = r >= p.min;
  if (!ok || SHOW_ALL)
    console.log(
      `${ok ? "pass" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (min ${p.min})  ${p.label}`,
    );
  return ok;
}

function mixPasses(r: Mix, lookName: string, mode: Mode) {
  mixChecks++;
  mixWorst = Math.min(mixWorst, r.worst);
  if (r.worst >= 4.5) return true;
  console.log(
    `FAIL  ${r.worst.toFixed(2)}:1  ${lookName} ${mode} ${r.areas.join(" + ")} ${r.part} ${r.text} at ${r.at}`,
  );
  return false;
}

function checkPairs(lookName: string) {
  for (const mode of MODES) {
    console.log(`\n${lookName}, ${mode}`);
    failed += contrastPairs.filter((p) => !pairPasses(p, mode)).length;
  }
}

function checkMixes(lookName: string) {
  for (const mode of MODES)
    for (const areas of MIX_COMBOS)
      failed += checkMix(areas, mode).filter((r) => !mixPasses(r, lookName, mode)).length;
}

for (const look of LOOKS) {
  withLookColours(look, () => {
    checkPairs(look.name);
    checkMixes(look.name);
  });
}
console.log(
  `\nMixes: ${mixChecks} checks over ${LOOKS.length} looks (mixes of 1 to 3 areas, worst point of each oklch gradient, with text-zone noise), lowest ${mixWorst.toFixed(2)}:1`,
);
console.log(
  failed
    ? `\n${failed} failed`
    : `\nAll ${contrastPairs.length * 2 * LOOKS.length} pairs in ${LOOKS.length} looks and ${mixChecks} mix checks pass WCAG 2.1 AA`,
);
process.exit(failed ? 1 : 0);
