import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function layer(file: string, selector: string): number {
  const lines = readFileSync(join(import.meta.dirname, "../../../src", file), "utf8").split("\n");
  const start = lines.indexOf(`${selector} {`);
  const rule = lines.slice(start, lines.indexOf("}", start));
  const line = rule.find((l) => l.trim().startsWith("z-index:"));
  return Number(line?.split(":")[1]?.replace(";", ""));
}

const TOASTS = "components/toast/toast.module.css";

const bars = [
  ["tab bar", "shell/tab-bar/tab-bar.module.css", ".tabbar"],
  ["rail", "shell/rail/rail.module.css", ".rail"],
  ["subpage", "components/add-panel/add-panel.module.css", ".page"],
];

describe("toast layer", () => {
  it.each(bars)("a toast draws under the %s that holds the Add panel", (_bar, file, rule) => {
    expect(layer(TOASTS, ".viewport")).toBeLessThan(layer(file, rule));
  });

  it.each(bars)("an error toast draws over the %s and its open Add panel", (_bar, file, rule) => {
    expect(layer(TOASTS, ".viewport:has(.error)")).toBeGreaterThan(layer(file, rule));
  });
});

describe("toast above Skip", () => {
  it("lifts the toasts when a footer marks Skip above its button", () => {
    const css = readFileSync(join(import.meta.dirname, "../../../src", TOASTS), "utf8");
    expect(css).toMatch(/body:has\(\[data-skip-above\]\) \.viewport \{\s*bottom:/);
  });
});
