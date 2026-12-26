// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../tokens/design-tokens.css", import.meta.url), "utf8");

function valuesAfter(selector: string) {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/^\s*(--[\w-]+):\s*(.+);$/gm)].map((found) => [found[1], found[2]]),
  );
}

describe("a page that is always dark", () => {
  it("gets the same values as a device in dark mode", () => {
    const onDarkDevice = valuesAfter("@media (prefers-color-scheme: dark)");
    const onDarkPage = valuesAfter(':root[data-theme="dark"]');
    expect(onDarkDevice).toMatchObject({ "--background-primary": "var(--color-neutral-900)" });
    expect(onDarkPage).toEqual(onDarkDevice);
  });
});
