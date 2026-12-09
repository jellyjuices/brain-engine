import { describe, expect, it } from "vitest";
import { filedLinesIn, withoutFiledLine } from "@/lib/notes/filed-line.ts";

const BODY = [
  "# To-dos",
  "",
  "- 2026-11-04 · Done: Oil the hinges",
  "",
  "# Notes",
  "",
  "- 2026-11-02 · Slept badly · about Sleep",
  "- 2026-11-03 · feeling · Proud of the shed · check",
  "- Plain bullet",
  "",
].join("\n");

describe("filed lines in a note body", () => {
  it("finds facts and feelings in the Notes section only", () => {
    expect([...filedLinesIn(BODY).values()]).toEqual([
      {
        line: "- 2026-11-02 · Slept badly · about Sleep",
        date: "2026-11-02",
        text: "Slept badly · about Sleep",
      },
      {
        line: "- 2026-11-03 · feeling · Proud of the shed · check",
        date: "2026-11-03",
        text: "Proud of the shed · check",
      },
    ]);
  });

  it("removes one line from the Notes section and keeps the rest", () => {
    const out = withoutFiledLine(BODY, "- 2026-11-02 · Slept badly · about Sleep");
    expect(out).toBe(BODY.replace("- 2026-11-02 · Slept badly · about Sleep\n", ""));
  });

  it("will not remove a line outside the Notes section", () => {
    expect(withoutFiledLine(BODY, "- 2026-11-04 · Done: Oil the hinges")).toBeUndefined();
  });
});
