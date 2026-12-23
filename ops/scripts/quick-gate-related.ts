export type Sources = Map<string, string>;

export const SOURCE_ROOTS = ["app/src", "app/test", "engine/shared"];
export const SOURCE_FILE = /\.(ts|tsx|css)$/;

const APP_TEST = /^app\/test\/.*\.test\.tsx?$/;
const TYPE_ONLY = /\b(?:import|export)\s+type\s[^;"']*?\bfrom\s*["'][^"']+["']/g;
const SPECIFIER = /(?:\bfrom|\bimport|@import|\bimport\s*\(|\bvi\.mock\s*\()\s*["']([^"']+)["']/g;
const ALIASES = [
  ["@/", "app/src/"],
  ["@shared/", "engine/shared/"],
];

function joined(from: string, spec: string): string {
  const parts = from.split("/").slice(0, -1);
  for (const part of spec.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== ".") parts.push(part);
  }
  return parts.join("/");
}

function target(from: string, spec: string, sources: Sources): string | undefined {
  const alias = ALIASES.find(([prefix]) => spec.startsWith(prefix));
  const path = alias
    ? spec.replace(alias[0], alias[1])
    : spec.startsWith(".")
      ? joined(from, spec)
      : "";
  return path && sources.has(path) ? path : undefined;
}

function importersOf(sources: Sources): Map<string, string[]> {
  const importers = new Map<string, string[]>();
  for (const [from, code] of sources) {
    for (const match of code.replace(TYPE_ONLY, "").matchAll(SPECIFIER)) {
      const to = target(from, match[1]!, sources);
      if (to) importers.set(to, [...(importers.get(to) ?? []), from]);
    }
  }
  return importers;
}

function distances(changed: string[], sources: Sources): Map<string, number> {
  const importers = importersOf(sources);
  const found = new Map(changed.map((file) => [file, 0]));
  for (const [file, distance] of found) {
    for (const importer of importers.get(file) ?? []) {
      if (!found.has(importer)) found.set(importer, distance + 1);
    }
  }
  return found;
}

function stem(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).replace(/(\.test|\.module)?\.[^.]+$/, "");
}

function namedAfter(test: string, changed: string[]): boolean {
  const name = stem(test);
  return changed.some((file) => name === stem(file) || name.startsWith(`${stem(file)}-`));
}

export function relatedTests(changed: string[], sources: Sources): string[] {
  const found = distances(changed, sources);
  const rank = (test: string) => {
    const distance = found.get(test)!;
    if (distance === 0) return 0;
    return namedAfter(test, changed) ? 1 : 1 + distance;
  };
  const tests = [...found.keys()].filter((file) => APP_TEST.test(file)).sort();
  return spread(tests, rank);
}

function spread(tests: string[], rank: (test: string) => number): string[] {
  const taken = new Map<string, number>();
  const turn = new Map(
    tests.map((test) => {
      const group = `${rank(test)} ${test.slice(0, test.lastIndexOf("/"))}`;
      taken.set(group, (taken.get(group) ?? 0) + 1);
      return [test, taken.get(group)!];
    }),
  );
  return tests.sort(
    (a, b) => rank(a) - rank(b) || turn.get(a)! - turn.get(b)! || a.localeCompare(b),
  );
}
