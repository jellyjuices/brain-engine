import { afterEach, describe, expect, it } from "vitest";
import { routeSnapshot } from "@/lib/platform/router.ts";
import { hasBottomBar } from "@/shell/tab-bar/tab-bar-screens.ts";

function routeAt(path: string) {
  history.replaceState(null, "", path);
  return routeSnapshot();
}

afterEach(() => history.replaceState(null, "", "/"));

describe("a toast stays clear of what is at the bottom", () => {
  it.each([
    ["/todos", true],
    ["/journal", true],
    ["/ask", true],
    ["/build/person", true],
    ["/check/2026-11-05-walk", true],
    ["/intake", true],
    ["/resource", true],
    ["/note/people/alex.md?edit=1", true],
    ["/goal/goals/sample-goal.md?edit=1", true],
    ["/note/people/alex.md", false],
    ["/settings", false],
    ["/brain/people", false],
  ])("%s has a bar or buttons at the bottom: %s", (path, expected) => {
    expect(hasBottomBar(routeAt(path))).toBe(expected);
  });
});
