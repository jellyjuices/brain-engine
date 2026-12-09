import { beforeEach, describe, expect, it } from "vitest";
import {
  beginPull,
  endPull,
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
    expect(landing().map((i) => i.id)).toEqual([add.id]);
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
