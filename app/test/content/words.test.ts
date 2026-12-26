// @vitest-environment node
import { expect, it } from "vitest";

const FILES = import.meta.glob<string>("../../src/content/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});
const TEXT = /"([^"\n]*)"|`([^`]*)`/g;
const NEVER =
  /\b(absorb|triage|loop|outcome|drop|park|schedule|snooze|force push|unable|choose|enter|lens|find)\b/i;
const SHORT_FORM = /n't\b|'(re|ll|ve|m)\b|\b(it|what|that|there|here|who|let)'s\b/i;
const VIEW_BUTTON = /^View\b/;

function textsIn(source: string): string[] {
  const code = source.replace(/^import .*$|^\s*"[^"]*":/gm, "");
  return [...code.matchAll(TEXT)].map((match) => match[1] ?? match[2] ?? "");
}

const TEXTS = Object.entries(FILES).flatMap(([file, source]) =>
  textsIn(source).map((text) => `${file.split("/").at(-1)}: ${text}`),
);

it("finds the texts of the app", () => {
  expect(TEXTS).toContain("common.ts: Get details");
});

it.each([
  ["a word from the never list", NEVER],
  ["a short form", SHORT_FORM],
])("no text has %s", (_name, pattern) => {
  expect(TEXTS.filter((text) => pattern.test(text))).toEqual([]);
});

it("no button says View", () => {
  expect(TEXTS.filter((text) => VIEW_BUTTON.test(text.split(": ")[1]!))).toEqual([]);
});
