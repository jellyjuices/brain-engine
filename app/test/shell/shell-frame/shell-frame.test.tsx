import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { TAB_BAR_RULES } from "@/shell/tab-bar/tab-bar-screens.ts";
import { renderShell, resetShell, stubUnsorted } from "../shell-setup.tsx";

const PLACES = [
  { label: copy.nav.todos, path: "/todos" },
  { label: copy.nav.goals, path: "/goals" },
  { label: copy.nav.find, path: "/find" },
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
  it.each([
    ...PLACES.map((p) => ({ ...p, nav: "tab bar", size: "phone" as const })),
    ...PLACES.map((p) => ({ ...p, nav: "rail", size: "wide" as const })),
  ])("the $nav goes to $label at $path", async ({ label, path, size }) => {
    const user = userEvent.setup({ delay: null });
    renderShell(size, "/settings");
    await user.click(within(mainNav()).getByRole("link", { name: label }));
    expect(location.pathname).toBe(path);
  });

  it.each(PLACES)("marks $label as the current place after a tap", async ({ label }) => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone", "/settings");
    await user.click(within(mainNav()).getByRole("link", { name: label }));
    expect(within(mainNav()).getByRole("link", { current: "page" })).toHaveAccessibleName(label);
  });

  it("marks Brain as the current place on a note", () => {
    renderShell("wide", "/note/people/sample-person.md");
    expect(within(mainNav()).getByRole("link", { current: "page" })).toHaveAccessibleName(
      copy.nav.brain,
    );
  });

  it("marks no place on an old screen that has none", () => {
    renderShell("phone", "/journal");
    expect(within(mainNav()).queryByRole("link", { current: "page" })).toBeNull();
  });

  it("the wide layout shows one rail with Settings and no tab bar", () => {
    renderShell("wide");
    expect(
      screen.getAllByRole("navigation").map((nav) => within(nav).getAllByRole("link").length),
    ).toEqual([5]);
  });

  it("the phone layout keeps Settings out of the tab bar", () => {
    renderShell("phone");
    expect(within(mainNav()).queryByRole("link", { name: copy.nav.settings })).toBeNull();
  });

  it("the popover layout draws the compact shell with every place", () => {
    const { container } = renderShell("popover");
    expect(container.firstElementChild).toHaveAttribute("data-layout", "popover");
    expect(
      within(mainNav())
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(PLACES.map((place) => place.label));
  });

  it("the first Tab lands on the skip link", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone");
    await user.tab();
    expect(document.activeElement).toHaveTextContent(copy.nav.skipTo(copy.nav.todos));
  });

  it("the skip link moves focus to the main area", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("phone");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(document.activeElement).toContainElement(screen.getByText("Screen for 2026-11-05"));
  });

  it("on wide screens Tab goes from the skip link to Add in the rail", async () => {
    const user = userEvent.setup({ delay: null });
    renderShell("wide");
    await user.tab();
    await user.tab();
    expect(document.activeElement).toHaveAccessibleName(copy.nav.add);
  });
});

describe("ShellFrame bottom nav on edit and create screens", () => {
  it.each([
    "/add",
    "/build/goal",
    "/goal-todos",
    "/intake",
    "/resource",
    "/check",
    "/note/people/sample-person.md?edit=1",
  ])("hides the tab bar at %s", (path) => {
    renderShell("phone", path);
    expect(screen.queryByRole("navigation", { name: copy.nav.main })).toBeNull();
  });

  it.each(["/todos", "/goals", "/brain", "/note/people/sample-person.md"])(
    "shows the tab bar at %s",
    (path) => {
      renderShell("phone", path);
      expect(mainNav()).toBeTruthy();
    },
  );

  it("shows the tab bar only on the listed browse screens", () => {
    const shown = Object.entries(TAB_BAR_RULES).filter(([, rule]) => rule === "show");
    expect(shown.map(([name]) => name).sort()).toEqual(
      [
        "ask",
        "brain",
        "care",
        "find",
        "goal",
        "goals",
        "inbox",
        "journal",
        "report",
        "settings",
        "timeline",
        "today",
        "todos",
        "unsynced",
      ].sort(),
    );
  });
});
