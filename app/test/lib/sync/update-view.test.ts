import { describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import type { UpdateStatus } from "@/lib/sync/update-api.ts";
import { checkedText, homeView, newApp } from "@/lib/sync/update-view.ts";
import { NEW, OLD, ON_NEW, READY, run, status } from "../../screens/settings/update-fake.ts";

const AT = "2026-11-05T15:00:00";
const words = copy.settings;

describe("what the home server section shows", () => {
  it.each([
    ["no run and no new version", status(), { kind: "idle" }],
    ["a new version", status(READY), { kind: "ready", to: NEW }],
    [
      "a run in progress",
      status({ ...READY, run: run({ step: "install" }) }),
      { kind: "running", to: NEW, step: "install" },
    ],
    [
      "a failed run",
      status({ ...READY, run: run({ state: "failed", reason: "The new version did not start." }) }),
      { kind: "failed", to: NEW, hint: `The new version did not start. Version ${OLD} is back.` },
    ],
    [
      "a failed run with no reason",
      status({ ...READY, run: run({ state: "failed" }) }),
      { kind: "failed", to: NEW, hint: `Version ${OLD} is back.` },
    ],
    [
      "a failed run of an older release",
      status({ ...READY, run: run({ to: "9.153.0", state: "failed" }) }),
      { kind: "ready", to: NEW },
    ],
    [
      "a failed app step",
      status({ ...ON_NEW, run: run({ state: "appFailed", reason: "The app did not build." }) }),
      {
        kind: "appFailed",
        to: NEW,
        hint: `The app did not build. ${words.appFailedHint(NEW)}`,
      },
    ],
    [
      "a run that ended 23 hours ago",
      status({ ...ON_NEW, run: run({ state: "done", finished: "2026-11-04T16:00:00" }) }),
      { kind: "done", to: NEW },
    ],
    [
      "a run that ended 25 hours ago",
      status({ ...ON_NEW, run: run({ state: "done", finished: "2026-11-04T14:00:00" }) }),
      { kind: "idle" },
    ],
    [
      "a git checkout with a new version",
      status({ ...READY, source: "git" as const }),
      { kind: "git" },
    ],
  ])("%s", (_name, given, view) => {
    expect(homeView({ status: given, at: AT })).toEqual(view);
  });
});

describe("when the last check was", () => {
  it.each<[string, Partial<UpdateStatus>, string]>([
    ["never", {}, "Not checked yet"],
    ["never, and the check failed", { checkFailed: true }, "Could not check. Not checked yet"],
    ["10 seconds ago", { checked: "2026-11-05T14:59:50" }, "Up to date. Checked just now"],
    ["this morning", { checked: "2026-11-05T06:12:00" }, "Up to date. Checked today at 6:12 a.m."],
    [
      "yesterday, and the check failed today",
      { checked: "2026-11-04T06:12:00", checkFailed: true },
      "Could not check. Last checked yesterday at 6:12 a.m.",
    ],
    [
      "three days ago",
      { checked: "2026-11-02T06:12:00" },
      "Up to date. Checked Nov 2 at 6:12 a.m.",
    ],
    [
      "this morning, with a new version",
      { ...READY, checked: "2026-11-05T06:12:00" },
      "Checked today at 6:12 a.m.",
    ],
  ])("%s", (_name, given, text) => {
    expect(checkedText({ status: status(given), at: AT }).replace(/\s/g, " ")).toBe(text);
  });
});

describe("the new app for this device", () => {
  it.each([
    ["the run is done and this app is older", run({ state: "done" }), "9.9.0", NEW],
    ["this app is already the new one", run({ state: "done" }), NEW, undefined],
    ["this app is newer than the run", run({ state: "done" }), "10.0.0", undefined],
    ["the app step failed", run({ state: "appFailed" }), OLD, undefined],
    ["nothing ran", undefined, OLD, undefined],
  ])("%s", (_name, ended, appVersion, ready) => {
    expect(newApp(status({ ...ON_NEW, run: ended }), appVersion)).toBe(ready);
  });
});
