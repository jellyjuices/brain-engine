import { relatedTests, type Sources } from "./quick-gate-related.ts";

export type Step = { name: string; cmd: string; args: string[] };
export type PlanContext = {
  exists: (path: string) => boolean;
  list: (dir: string) => string[];
  sources: () => Sources;
};

export const STEP_TIMEOUT_SECONDS = 90;
export const APP_TEST_FILE_LIMIT = 40;
export const MAX_PARALLEL_STEPS = 2;
const MAX_DETAIL_LINES = 10;
const MAX_OUTPUT_CHARS = 2500;
const MAX_LINE_CHARS = 160;

const FORMAT_FILES = /^(app|worker\/src|worker\/test)\//;
const LINT_FILES = /^(app|worker\/src|worker\/test)\/.*\.(ts|tsx|js|mjs)$/;
const STYLE_FILES = /^app\/src\/.*\.css$/;
const APP_FILES = /^app\/.*\.(ts|tsx|css)$/;
const NODE_TEST_FILE = /^(engine|worker)\/test\/.*\.test\.ts$/;
const NODE_SOURCE_FILE = /^(engine|worker)\/(src|bin|shared)\/(?:.*\/)?([^/]+)\.(ts|tsx)$/;
const NODE_SUPPORT_FILE = /^(engine|worker)\/test\/(?!.*\.test\.ts$)/;
const APP_SHARED_FILE = /^app\/(test\/setup\.[^/]+|vite\.config\.ts|vitest\.[^/]+)$/;
const CONFIG_FILE = /(^|\/)(package\.json|tsconfig[^/]*\.json|vitest\.[^/]+|vite\.config\.ts)$/;
const SHARED_SOURCE = /^engine\/shared\//;
const ALL_PROJECTS = ["engine", "app", "worker"];
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");
const SIGNAL =
  /(✖|✗|×|✘|\bFAIL\b|\bnot ok\b|Error|\berror\b|\bTS\d{4}\b|\[warn\]|\bexpected\b|\bactual\b|^\s*[+-] )/;

function projectOf(file: string): string[] {
  const head = file.split("/")[0];
  if (!file.includes("/")) return ALL_PROJECTS;
  return ALL_PROJECTS.includes(head) ? [head] : [];
}

function shellWord(word: string): string {
  return /^[\w@%+=:,./-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`;
}

export function commandText(step: Step): string {
  return [step.cmd, ...step.args].map(shellWord).join(" ");
}

export function timeoutMessage(step: Step, seconds = STEP_TIMEOUT_SECONDS): string {
  return `TIMEOUT ${step.name} after ${seconds} s. Do not run the gate again as it is. Run only: ${commandText(step)}`;
}

function clip(line: string): string {
  return line.length > MAX_LINE_CHARS ? `${line.slice(0, MAX_LINE_CHARS - 3)}...` : line;
}

export function cutOutput(
  output: string,
  maxLines = MAX_DETAIL_LINES,
  maxChars = MAX_OUTPUT_CHARS,
): string[] {
  const lines = output
    .replace(ANSI, "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== "");
  const unique = [...new Set(lines)];
  const signal = unique.filter((line) => SIGNAL.test(line));
  const chosen = (signal.length ? signal : unique.slice(-maxLines)).slice(0, maxLines);
  const kept: string[] = [];
  let used = 0;
  for (const line of chosen.map(clip)) {
    if (used + line.length + 1 > maxChars) break;
    kept.push(line);
    used += line.length + 1;
  }
  return kept;
}

export function report(
  results: { name: string; ok: boolean; message: string; timedOut?: boolean }[],
  maxChars = MAX_OUTPUT_CHARS,
): string[] {
  const failed = results.filter((result) => !result.ok);
  const budget = Math.max(
    200,
    Math.floor((maxChars - 120 * results.length) / (failed.length || 1)),
  );
  const lines = results.flatMap((result) => {
    if (result.ok) return [`PASS ${result.name}`];
    if (result.timedOut) return [result.message];
    return [`FAIL ${result.name}`, ...cutOutput(result.message, MAX_DETAIL_LINES, budget)];
  });
  return [...lines, failed.length ? `${failed.length} GATE(S) FAIL` : "ALL GATES PASS"];
}

function matchingTest(file: string, exists: PlanContext["exists"]): string[] {
  const match = NODE_SOURCE_FILE.exec(file);
  const test = match ? `${match[1]}/test/${match[3]}.test.ts` : "";
  return test && exists(test) ? [test] : [];
}

export function nodeTestsFor(files: string[], context: PlanContext): string[] {
  const every = new Set<string>();
  for (const file of files) {
    if (NODE_SUPPORT_FILE.test(file)) every.add(file.split("/")[0]);
    if (CONFIG_FILE.test(file) && !file.startsWith("app/")) {
      for (const project of projectOf(file).filter((p) => p !== "app")) every.add(project);
    }
  }
  const all = [...every].flatMap((project) =>
    context.list(`${project}/test`).filter((file) => file.endsWith(".test.ts")),
  );
  const named = files.flatMap((file) =>
    NODE_TEST_FILE.test(file) ? [file] : matchingTest(file, context.exists),
  );
  return [...new Set([...all, ...named])].sort();
}

function fromApp(file: string): string {
  return file.startsWith("app/") ? file.slice(4) : `../${file}`;
}

function vitest(name: string, args: string[]): Step {
  return { name, cmd: "node_modules/.bin/vitest", args };
}

function appTestStep(files: string[], context: PlanContext): Step | null {
  const all = files.some(
    (file) =>
      APP_SHARED_FILE.test(file) || (CONFIG_FILE.test(file) && !/^(engine|worker)\//.test(file)),
  );
  const changed = files.filter((file) => APP_FILES.test(file) || SHARED_SOURCE.test(file));
  const base = ["--root", "app", "--bail=1"];
  if (all) return vitest("app tests", ["run", ...base]);
  if (!changed.length) return null;
  const tests = relatedTests(changed, context.sources());
  const limit = Math.max(
    APP_TEST_FILE_LIMIT,
    tests.filter((test) => changed.includes(test)).length,
  );
  if (tests.length <= limit) {
    return vitest("app tests", [
      "related",
      "--run",
      ...base,
      "--passWithNoTests",
      ...changed.map(fromApp),
    ]);
  }
  return vitest(`app tests (${limit} closest of ${tests.length})`, [
    "run",
    ...base,
    ...tests.slice(0, limit).map(fromApp),
  ]);
}

function projectsFor(files: string[]): string[] {
  const touched = new Set<string>();
  for (const file of files) {
    const wide = SHARED_SOURCE.test(file) || CONFIG_FILE.test(file);
    const owners = wide || file.includes("/") ? projectOf(file) : [];
    for (const project of SHARED_SOURCE.test(file) ? ALL_PROJECTS : owners) touched.add(project);
  }
  return ALL_PROJECTS.filter((project) => touched.has(project));
}

function typecheck(name: string, config: string): Step {
  return {
    name: `typecheck ${name}`,
    cmd: "node_modules/.bin/tsc",
    args: ["--noEmit", "-p", config],
  };
}

function typecheckSteps(files: string[]): Step[] {
  return projectsFor(files).flatMap((project) =>
    project === "app"
      ? [typecheck("app", "app"), typecheck("app-design", "app/tsconfig.design.json")]
      : [typecheck(project, project)],
  );
}

export function planSteps(files: string[], context: PlanContext): Step[] {
  if (files.length === 0) return [];
  const formatted = files.filter((file) => FORMAT_FILES.test(file));
  const linted = files.filter((file) => LINT_FILES.test(file));
  const styles = files.filter((file) => STYLE_FILES.test(file));
  const nodeTests = nodeTestsFor(files, context);
  const appTests = appTestStep(files, context);
  const steps: (Step | null)[] = [
    appTests,
    nodeTests.length
      ? {
          name: "node tests",
          cmd: "node",
          args: [
            "--disable-warning=ExperimentalWarning",
            "--test",
            "--test-concurrency=1",
            ...nodeTests,
          ],
        }
      : null,
    ...typecheckSteps(files),
    linted.length
      ? {
          name: "lint",
          cmd: "node_modules/.bin/oxlint",
          args: ["--threads=2", "-c", "app/.oxlintrc.json", ...linted],
        }
      : null,
    styles.length ? { name: "style", cmd: "node_modules/.bin/stylelint", args: styles } : null,
    formatted.length
      ? {
          name: "format",
          cmd: "node_modules/.bin/prettier",
          args: ["--check", "--ignore-unknown", ...formatted],
        }
      : null,
    {
      name: "size",
      cmd: "node",
      args: ["ops/scripts/size-check.mjs", "app/src", "engine/src", "engine/bin", "worker/src"],
    },
  ];
  return steps.filter((step): step is Step => step !== null);
}
