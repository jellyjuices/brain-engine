import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function css(file: string): string {
  return readFileSync(join(import.meta.dirname, "../../src", file), "utf8");
}

function rule(file: string, selector: string): string {
  const text = css(file);
  const start = text.indexOf(`${selector} {`);
  return start < 0 ? "" : text.slice(start, text.indexOf("}", start));
}

describe("screen layout", () => {
  it("keeps each part of a scrolling screen at its full height, so long note text never sits under Linked from", () => {
    expect(rule("shell/screen-host.module.css", ".screen")).toContain("overflow-y: auto");
    expect(rule("shell/screen-host.module.css", ":where(.screen > *)")).toContain("flex-shrink: 0");
  });
});
