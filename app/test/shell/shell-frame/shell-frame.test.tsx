import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { renderShell, resetShell, stubUnsorted } from "../shell-setup.tsx";

const PLACES = [
  { label: copy.nav.todos, path: "/todos" },
  { label: copy.nav.goals, path: "/goals" },
  { label: copy.nav.search, path: "/find" },
  { label: copy.nav.brain, path: "/brain" },
];

function mainNav() {
  return screen.getByRole("navigation", { name: copy.nav.main });
}

beforeEach(() => stubUnsorted(0));

afterEach(() => {
  cleanup();
  resetShell();
});

describe("ShellFrame", () => {
  it.each(PLACES)("a tap on $label goes to $path and marks it current", async ({ label, path }) => {
    const user = userEvent.setup({ delay: null });
    renderShell("wide", "/settings");
    await user.click(within(mainNav()).getByRole("link", { name: label }));
    expect([
      location.pathname,
      within(mainNav()).getByRole("link", { current: "page" }).textContent,
    ]).toEqual([path, label]);
  });

  it("marks Brain as the current place on a note", () => {
    renderShell("wide", "/note/people/sample-person.md");
    expect(within(mainNav()).getByRole("link", { current: "page" })).toHaveAccessibleName(
      copy.nav.brain,
    );
  });

  it("marks no place on an old screen that has none", () => {
    renderShell("wide", "/journal");
    expect(within(mainNav()).queryByRole("link", { current: "page" })).toBeNull();
  });

  it("the wide layout shows one rail with Settings and no tab bar", () => {
    renderShell("wide");
    expect(
      screen.getAllByRole("navigation").map((nav) => within(nav).getAllByRole("link").length),
    ).toEqual([5]);
  });

  it("the first Tab lands on the skip link, and it moves focus to the main area", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone");
    await user.tab();
    expect(document.activeElement).toHaveTextContent(copy.nav.skipTo(copy.nav.todos));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toContainElement(screen.getByText("Screen for 2026-11-05"));
  });
});

describe("ShellFrame bottom nav on a small screen", () => {
  it.each([
    "/add",
    "/settings",
    "/goal/goals/sample-goal.md",
    "/goals/stopped",
    "/brain/people",
    "/brain/archive",
    "/note/people/sample-person.md",
  ])("hides the tab bar on the subpage %s", (path) => {
    renderShell("phone", path);
    expect(screen.queryByRole("navigation", { name: copy.nav.main })).toBeNull();
  });

  it.each(["/todos", "/goals", "/find", "/brain", "/brain/no-such-folder"])(
    "shows the tab bar at %s",
    (path) => {
      renderShell("phone", path);
      expect(mainNav()).toBeTruthy();
    },
  );
});
