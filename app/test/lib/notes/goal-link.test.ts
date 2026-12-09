// @vitest-environment node
import { describe, expect, it } from "vitest";
import { openTodoPicks } from "@/lib/notes/goal-link.ts";
import { fixture } from "../../helpers.ts";

const goal = { path: "goals/sample-goal.md", title: "Sample goal" };

describe("openTodoPicks", () => {
  it("lists each open to-do with its note", () => {
    const picks = openTodoPicks(fixture());
    expect(picks).toContainEqual({
      key: "areas/fitness.md::Buy a sample item",
      text: "Buy a sample item",
      path: "areas/fitness.md",
      noteTitle: "Fitness",
    });
    expect(picks.some((p) => p.text === "Book a sample visit")).toBe(false);
  });
});

describe("openTodoPicks for a goal", () => {
  it("leaves out a to-do that already points at that goal", () => {
    const notes = fixture().map((n) =>
      n.path === "areas/fitness.md"
        ? {
            ...n,
            body: n.body.replace(
              "Buy a sample item",
              "Buy a sample item · toward [Sample goal](../goals/sample-goal.md)",
            ),
          }
        : n,
    );
    const texts = openTodoPicks(notes, goal.path).map((p) => p.text);
    expect(texts).not.toContain("Buy a sample item");
    expect(openTodoPicks(notes).map((p) => p.text)).toContain("Buy a sample item");
  });
});
