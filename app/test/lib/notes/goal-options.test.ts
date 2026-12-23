// @vitest-environment node
import { describe, expect, it } from "vitest";
import { monthsAhead } from "@/lib/notes/goal-options.ts";

describe("the quick days of a goal", () => {
  it.each([
    [1, "2026-11-05", "2026-12-05"],
    [3, "2026-12-23", "2027-03-23"],
    [6, "2026-08-31", "2027-02-28"],
    [1, "2027-12-31", "2028-01-31"],
  ])("%i months after %s is %s", (count, now, day) => {
    expect(monthsAhead(count, now)).toBe(day);
  });
});
