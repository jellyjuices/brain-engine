import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { go } from "@/lib/platform/router.ts";
import { GoalsScreen } from "@/screens/goals/goals.tsx";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { SAMPLE_GOAL } from "./goal-fixture.ts";

function serve() {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      Promise.resolve(
        url === "/api/goals" ? reply(200, { goals: [SAMPLE_GOAL] }) : reply(404, { error: "No" }),
      ),
    ),
  );
}

beforeAll(unlockTestVault);

beforeEach(() => go("/goals"));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Goals tab", () => {
  it("shows each goal with its percent bar from the one goals list", async () => {
    serve();
    render(<GoalsScreen />);
    const card = await screen.findByRole("article", { name: "Sample goal" });
    expect(within(card).getByRole("progressbar", { name: "Sample goal" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
  });

  it("Add goal opens the goal builder", async () => {
    const user = userEvent.setup({ delay: null });
    serve();
    render(<GoalsScreen />);
    await user.click(screen.getByRole("button", { name: copy.goals.addGoal }));
    expect(location.pathname).toBe("/build/goal");
  });

  it("puts subgoals and the goal's own decisions under it", async () => {
    serve();
    render(<GoalsScreen />);
    const card = await screen.findByRole("article", { name: "Sample goal" });
    expect(
      within(card)
        .getAllByRole("link")
        .map((a) => a.getAttribute("href")),
    ).toEqual([
      "/goal/goals/sample-goal.md",
      "/goal/goals/run-more.md",
      "/note/decisions/sample-decision.md",
    ]);
  });

  it("says when the home server is out of reach", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    render(<GoalsScreen />);
    expect(await screen.findByText(copy.goals.offlineTitle)).toBeInTheDocument();
  });
});
