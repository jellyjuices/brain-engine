// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loopsIn } from "@shared/todos/index.ts";
import { note } from "../../helpers.ts";

function first(line: string) {
  return loopsIn(
    note("projects/p.md", `# To-dos\n\n${line}\n`, { type: "Project", title: "P" }),
  )[0]!;
}

describe("a to-do typed with a date and names in its text", () => {
  it("shows the leading date and the @name", () => {
    const l = first("- [ ] 2026-11-23 Book a follow up with Robin @Acme");
    expect(l.due).toBe("2026-11-23");
    expect(l.with).toEqual(["Acme"]);
    expect(l.text).toBe("2026-11-23 Book a follow up with Robin @Acme");
  });

  it.each([
    [
      "shows a trailing date and two names",
      "- [ ] Ask @Robin and @Omar 2026-12-01",
      "2026-12-01",
      ["Robin", "Omar"],
    ],
    [
      "keeps a real due token and real links over the text",
      "- [ ] 2026-11-23 Call @Robin · due 2026-12-05 · with [Sam](../people/sam.md)",
      "2026-12-05",
      ["[Sam](../people/sam.md)", "Robin"],
    ],
  ])("%s", (_name, line: string, due: string, names: string[]) => {
    const l = first(line);
    expect(l.due).toBe(due);
    expect(l.with).toEqual(names);
  });

  it("leaves a plain line alone", () => {
    const l = first("- [ ] Buy milk");
    expect(l.due).toBeUndefined();
    expect(l.with).toBeUndefined();
  });
});
