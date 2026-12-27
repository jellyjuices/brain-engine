import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import styles from "@/components/illustration/illustration.module.css";
import { PairCode } from "@/components/pair-code/pair-code.tsx";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { resetSyncState, startSync } from "@/lib/sync/sync.ts";
import { FindScreen } from "@/screens/find/find.tsx";
import { NoteMissing } from "@/screens/note/note-missing.tsx";
import { SCREENS } from "@/shell/screens.ts";
import { unlockTestVault } from "../helpers.ts";
import { reply } from "../shell/shell-setup.tsx";

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

function at(path: string) {
  history.replaceState(null, "", path);
  return <Host />;
}

function serve(status: number | "offline") {
  const asked: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      asked.push(url);
      if (status === "offline") throw new TypeError("offline");
      return reply(status, { error: "Broken" });
    }),
  );
  return asked;
}

const PAGES = [
  ["Goals", () => at("/goals"), "/api/goals"],
  ["a goal", () => at("/goal/goals/sample-goal.md"), "/api/goals/"],
  ["a report", () => at("/report/today"), "/api/reports/today"],
  ["intake", () => at("/intake"), "/api/intake/next"],
  ["the timeline in Me", () => at("/timeline/me"), "/api/intake/answers"],
  ["a missing note", () => <NoteMissing path="people/alex.md" />, "/api/note"],
  ["the pairing code", () => <PairCode />, "/api/"],
] as const;

const CASES = PAGES.flatMap(([page, draw, route]) =>
  (page === "the pairing code" ? [500 as const] : [500 as const, "offline" as const]).map(
    (status) => [page, status, draw, route] as const,
  ),
);

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

describe("offline and error pages", () => {
  it.each(CASES)(
    "%s on %s shows one drawing and a Try again that asks again",
    async (_page, status, draw, route) => {
      const asked = serve(status);
      render(draw());
      const again = await screen.findByRole("button", { name: copy.common.tryAgain });
      expect(document.querySelectorAll(`.${styles.illustration}`)).toHaveLength(1);
      const before = asked.filter((url) => url.startsWith(route)).length;

      await userEvent.click(again);

      await waitFor(() =>
        expect(asked.filter((url) => url.startsWith(route)).length).toBeGreaterThan(before),
      );
    },
  );

  it("a timeline that did not load shows the drawing and a Try again that syncs", async () => {
    const asked = serve(500);
    render(at("/timeline/people/alex.md"));
    const again = await screen.findByRole("button", { name: copy.common.tryAgain });
    expect(screen.getByRole("alert")).toHaveTextContent(copy.ask.timelineFailed);
    expect(document.querySelectorAll(`.${styles.illustration}`)).toHaveLength(1);

    await userEvent.click(again);

    await waitFor(() => expect(asked).toContain("/api/notes"));
  });

  it("Search offline shows the sign, and Ask comes back with the signal", async () => {
    serve("offline");
    const stop = startSync();
    render(<FindScreen />);
    expect(await screen.findByRole("status")).toHaveTextContent(copy.states.offlineSign);
    expect(screen.queryByRole("button", { name: copy.ask.title })).toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply(200, { now: "2026-11-05T09:00:00.000Z", notes: [] })),
    );

    window.dispatchEvent(new Event("online"));

    expect(await screen.findByRole("button", { name: copy.ask.title })).toBeInTheDocument();
    expect(screen.queryByText(copy.states.offlineSign)).toBeNull();
    stop();
  });
});
