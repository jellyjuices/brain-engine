import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { queueKeep } from "@/lib/sync/group-writes.ts";
import { enqueue, flush, list } from "@/lib/sync/outbox.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { unlockTestVault } from "../../helpers.ts";
import { SPLIT_ID, TODO_ID } from "../../found-helpers.ts";

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json(
      { error: "The helper read this again since you opened it. Look again." },
      { status: 409 },
    ),
  );
});

const QUEUE = {
  edit: () => queueEdit("areas/home.md", "# Notes\n\n- Paint the hall\n", "h-areas/home.md"),
  "keep-group": () => queueKeep({ id: SPLIT_ID, run: 1, keep: [TODO_ID], into: {} }),
  move: () => enqueue("move", { ref: "areas/home.md::Paint the hall", when: "tomorrow" }),
};

describe("a 409 from the home server", () => {
  it.each([
    ["edit", []],
    ["keep-group", []],
    ["move", [["move", 409]]],
  ] as const)("for a %s leaves the outbox as %j", async (kind, left) => {
    await QUEUE[kind]();

    await flush();

    expect((await list()).map((i) => [i.kind, i.refused])).toEqual(left);
  });
});
