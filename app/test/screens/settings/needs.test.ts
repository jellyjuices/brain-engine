import { describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { needsOf, type NeedsInput } from "@/screens/settings/needs.ts";
import { NEW, OLD, ON_NEW, READY, run, status } from "./update-fake.ts";

const words = copy.settings;
const NOTHING: NeedsInput = {
  away: false,
  loaded: { kind: "loading" },
  waiting: 0,
  faults: [],
};
const FIX = "Feed link must start with http:// or https://.";

function onServer(over: Parameters<typeof status>[0]): Partial<NeedsInput> {
  return {
    loaded: { kind: "ready", data: { status: status(over), at: "2026-11-05T15:00:00.000Z" } },
  };
}

describe("Needs you", () => {
  it.each<[string, Partial<NeedsInput>, unknown[]]>([
    ["nothing when all works", onServer({}), []],
    [
      "the home server in red when it is away",
      { away: true },
      [["server", words.awayTitle, words.awaySafe, "danger"]],
    ],
    [
      "an update that is ready",
      onServer(READY),
      [["server", words.updateReady, words.updateReadyHint(NEW), "primary"]],
    ],
    [
      "an update that runs",
      onServer({ ...READY, run: run() }),
      [["server", words.updating(NEW), words.updatingHint, "primary"]],
    ],
    [
      "a failed update in red",
      onServer({ ...READY, run: run({ state: "failed" }) }),
      [["server", words.updateFailed, words.versionBack(OLD), "danger"]],
    ],
    [
      "a failed app step in red",
      onServer({ ...ON_NEW, run: run({ step: "app", state: "appFailed" }) }),
      [["server", words.appFailed, words.appFailedHint(NEW), "danger"]],
    ],
    [
      "changes that wait in amber",
      { waiting: 1 },
      [["app/unsent", "Syncing 1 change…", words.unsentHere, "warning"]],
    ],
    [
      "changes that wait for a home server that is away",
      { waiting: 3, away: true },
      [
        ["server", words.awayTitle, words.awaySafe, "danger"],
        ["app/unsent", "Syncing 3 changes…", words.unsentWaits, "warning"],
      ],
    ],
    [
      "a plugin fault in red, with its fix and no page yet",
      { faults: [{ name: "calendar", title: "Calendar feed", fix: FIX }] },
      [[undefined, "Calendar feed needs a fix", FIX, "danger"]],
    ],
  ])("shows %s", (_name, input, rows) => {
    const needs = needsOf({ ...NOTHING, ...input });
    expect(needs.map(({ page, title, sub, variant }) => [page, title, sub, variant])).toEqual(rows);
  });
});
