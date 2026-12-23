import { test } from "node:test";
import assert from "node:assert/strict";
import {
  commandText,
  cutOutput,
  nodeTestsFor,
  planSteps,
  report,
  timeoutMessage,
} from "../../ops/scripts/quick-gate-plan.ts";

const KNOWN = new Set([
  "engine/test/digest.test.ts",
  "engine/test/calendar.test.ts",
  "engine/test/fixture.ts",
  "worker/test/relay.test.ts",
  "worker/test/fake-d1.ts",
]);

const context = {
  exists: (path: string) => KNOWN.has(path),
  list: (dir: string) => [...KNOWN].filter((path) => path.startsWith(`${dir}/`)),
  sources: () => new Map<string, string>(),
};

function importing(count: number): [string, string][] {
  return Array.from({ length: count }, (_, i) => [
    `app/test/screens/s${String(i).padStart(2, "0")}.test.tsx`,
    'import { go } from "@/lib/router.ts";',
  ]);
}

function appTests(files: string[], sources: [string, string][]) {
  const steps = planSteps(files, { ...context, sources: () => new Map(sources) });
  return steps.find((candidate) => candidate.name.startsWith("app tests"));
}

test("a module few test files import still runs every related app test", () => {
  const found = appTests(
    ["app/src/lib/router.ts"],
    [["app/src/lib/router.ts", ""], ...importing(40)],
  );

  assert.equal(found?.name, "app tests");
  assert.deepEqual(found?.args.slice(0, 2), ["related", "--run"]);
});

test("a widely used module runs only the closest test files, and the step says how many", () => {
  const found = appTests(
    ["app/src/lib/router.ts"],
    [
      ["app/src/lib/router.ts", ""],
      ["app/src/screens/far.tsx", 'export { go } from "../lib/router.ts";'],
      ["app/test/far.test.tsx", 'import { Far } from "@/screens/far.tsx";'],
      ["app/test/lib/router.test.ts", 'const router = await import("@/lib/router.ts");'],
      ["app/test/types.test.ts", 'import type { Route } from "@/lib/router.ts";'],
      ...importing(50),
    ],
  );
  const run = found?.args.slice(4) ?? [];

  assert.equal(found?.name, "app tests (40 closest of 52)");
  assert.equal(run.length, 40);
  assert.equal(run[0], "test/lib/router.test.ts");
  assert.ok(!run.includes("test/far.test.tsx"));
});

test("a changed test file always runs, however far the list is cut", () => {
  const changed = "app/test/zz.test.ts";
  const found = appTests(
    ["app/src/lib/router.ts", changed],
    [["app/src/lib/router.ts", ""], [changed, ""], ...importing(50)],
  );

  assert.equal(found?.args[4], "test/zz.test.ts");
});

function names(files: string[]): string[] {
  return planSteps(files, context).map((step) => step.name);
}

function step(files: string[], name: string) {
  return planSteps(files, context).find((candidate) => candidate.name === name);
}

test("no changed files plan no steps", () => {
  assert.deepEqual(planSteps([], context), []);
});

test("a changed app component runs related app tests and the app typechecks, not the engine", () => {
  const files = ["app/src/components/note-card/note-card.tsx"];

  assert.deepEqual(names(files), [
    "app tests",
    "typecheck app",
    "typecheck app-design",
    "lint",
    "format",
    "size",
  ]);
  assert.deepEqual(step(files, "app tests")?.args, [
    "related",
    "--run",
    "--root",
    "app",
    "--bail=1",
    "--passWithNoTests",
    "src/components/note-card/note-card.tsx",
  ]);
});

test("app tests stop at the first failure", () => {
  const args = step(["app/src/lib/clock.ts"], "app tests")?.args ?? [];

  assert.ok(args.includes("--bail=1"));
});

test("a changed engine source file also runs the engine test that matches its name", () => {
  const files = ["engine/src/digest/digest.ts"];

  assert.deepEqual(step(files, "node tests")?.args.slice(-1), ["engine/test/digest.test.ts"]);
  assert.deepEqual(names(files), ["node tests", "typecheck engine", "size"]);
});

test("a changed worker source file without a matching test runs no node tests", () => {
  assert.deepEqual(names(["worker/src/unlock.ts"]), ["typecheck worker", "lint", "format", "size"]);
});

test("a changed engine test file runs itself once", () => {
  const files = ["engine/test/calendar.test.ts", "engine/src/calendar.ts"];

  assert.deepEqual(nodeTestsFor(files, context), ["engine/test/calendar.test.ts"]);
});

test("a changed test fixture runs every test of its project only", () => {
  assert.deepEqual(nodeTestsFor(["engine/test/fixture.ts"], context), [
    "engine/test/calendar.test.ts",
    "engine/test/digest.test.ts",
  ]);
});

test("a changed worker fake runs every worker test", () => {
  assert.deepEqual(nodeTestsFor(["worker/test/fake-d1.ts"], context), [
    "worker/test/relay.test.ts",
  ]);
});

test("a changed root package.json runs all tests of all projects", () => {
  assert.deepEqual(step(["package.json"], "app tests")?.args, ["run", "--root", "app", "--bail=1"]);
  assert.deepEqual(nodeTestsFor(["package.json"], context), [
    "engine/test/calendar.test.ts",
    "engine/test/digest.test.ts",
    "worker/test/relay.test.ts",
  ]);
});

test("a changed app test setup file runs all app tests", () => {
  assert.deepEqual(step(["app/test/setup.ts"], "app tests")?.args.slice(0, 1), ["run"]);
});

test("a changed shared engine file types all three projects and feeds the app related run", () => {
  const files = ["engine/shared/todo-line.ts"];

  assert.deepEqual(
    names(files).filter((name) => name.startsWith("typecheck")),
    ["typecheck engine", "typecheck app", "typecheck app-design", "typecheck worker"],
  );
  assert.ok(step(files, "app tests")?.args.includes("../engine/shared/todo-line.ts"));
});

test("a docs-only change runs only the size step", () => {
  assert.deepEqual(names(["docs/roadmap.md", "README.md"]), ["size"]);
});

test("the command text quotes a file name with a space", () => {
  const text = commandText({ name: "format", cmd: "node", args: ["--check", "my note.md"] });

  assert.equal(text, "node --check 'my note.md'");
});

test("the timeout message names the step, the limit and the one command to run", () => {
  const message = timeoutMessage(
    { name: "app tests", cmd: "node_modules/.bin/vitest", args: ["run", "--root", "app"] },
    90,
  );

  assert.equal(
    message,
    "TIMEOUT app tests after 90 s. Do not run the gate again as it is. Run only: node_modules/.bin/vitest run --root app",
  );
});

test("cut output keeps the failing test name and the assertion, and drops the passing lines", () => {
  const output = [
    "✔ adds a note (1.2ms)",
    "✔ lists notes (0.8ms)",
    "✖ digest of a quiet week is empty (3.1ms)",
    "  AssertionError: Expected values to be strictly equal:",
    "  + actual - expected",
    "  + 3",
    "  - 0",
  ].join("\n");

  const lines = cutOutput(output);

  assert.deepEqual(lines, [
    "✖ digest of a quiet week is empty (3.1ms)",
    "  AssertionError: Expected values to be strictly equal:",
    "  + actual - expected",
    "  + 3",
    "  - 0",
  ]);
});

test("cut output stops at 10 lines and drops ANSI colour codes and repeats", () => {
  const noisy = Array.from({ length: 30 }, (_, i) => `\u001b[31merror TS${2300 + i}: bad\u001b[0m`);

  const lines = cutOutput([...noisy, ...noisy].join("\n"));

  assert.equal(lines.length, 10);
  assert.equal(lines[0], "error TS2300: bad");
});

test("cut output with no signal word keeps the last lines", () => {
  const output = Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n");

  assert.deepEqual(cutOutput(output, 3), ["line 17", "line 18", "line 19"]);
});

test("cut output clips a very long line", () => {
  const lines = cutOutput(`error ${"x".repeat(500)}`);

  assert.equal(lines[0].length, 160);
});

test("a run with failures ends with the count and stays under 2,500 characters", () => {
  const huge = Array.from({ length: 200 }, (_, i) => `error TS${i}: ${"y".repeat(120)}`).join("\n");
  const results = [
    { name: "typecheck app", ok: false, message: huge },
    { name: "node tests", ok: false, message: huge },
    { name: "lint", ok: false, message: huge },
    { name: "size", ok: true, message: "" },
  ];

  const lines = report(results);

  assert.equal(lines.at(-1), "3 GATE(S) FAIL");
  assert.ok(lines.join("\n").length < 2500);
  assert.ok(lines.includes("PASS size"));
});

test("a timed out step prints its timeout line, not a FAIL line", () => {
  const message = "TIMEOUT lint after 90 s. Do not run the gate again as it is. Run only: oxlint";

  const lines = report([{ name: "lint", ok: false, message, timedOut: true }]);

  assert.deepEqual(lines, [message, "1 GATE(S) FAIL"]);
});

test("a run where every step passes ends with ALL GATES PASS", () => {
  assert.deepEqual(report([{ name: "size", ok: true, message: "" }]), [
    "PASS size",
    "ALL GATES PASS",
  ]);
  assert.deepEqual(report([]), ["ALL GATES PASS"]);
});
