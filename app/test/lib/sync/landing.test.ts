import { beforeEach, describe, expect, it } from "vitest";
import {
  beginPull,
  endPull,
  filedPath,
  forgetLanded,
  landing,
  resetLanding,
  startLanding,
} from "@/lib/sync/landing.ts";

const add = {
  id: "5d1c2a7e-8b8f-4c1e-9a43-2f6f1c0d7b11",
  kind: "inbox",
  payload: { text: "Buy bike lights" },
  created_at: "2026-12-08T09:30:00.000Z",
};

describe("landing", () => {
  beforeEach(() => resetLanding());

  it("keeps a sent add after the pull ends, until the notes show it", () => {
    startLanding(add);
    endPull(beginPull());
    expect(landing().map((l) => l.item.id)).toEqual([add.id]);
  });

  it("keeps the path the server answered so a journal can be matched by it", () => {
    startLanding(
      { ...add, kind: "journal" },
      { saved: "journal", path: "journal/2026-12-08-0930.md" },
    );
    expect(landing().map((l) => l.path)).toEqual(["journal/2026-12-08-0930.md"]);
  });

  it("does not land an add the server filed outside the Inbox, and remembers where", () => {
    startLanding(add, { saved: "filed", path: "areas/health.md" });
    expect([landing(), filedPath(add.id)]).toEqual([[], "areas/health.md"]);
  });

  it("ignores a change that never shows in the Inbox", () => {
    startLanding({ ...add, kind: "done" }, { ok: true });
    expect(landing()).toEqual([]);
  });

  it("forgets a sent add once the notes show it", () => {
    startLanding(add);
    forgetLanded(new Set([add.id]));
    expect(landing()).toEqual([]);
  });

  it("gives up on a sent add the notes never show after three pulls", () => {
    startLanding(add);
    endPull(beginPull());
    endPull(beginPull());
    endPull(beginPull());
    expect(landing()).toEqual([]);
  });
});
