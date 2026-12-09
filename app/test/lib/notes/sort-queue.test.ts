// @vitest-environment node
import { describe, expect, it } from "vitest";
import { sortQueue } from "@/lib/notes/sort-queue.ts";

const items = [
  { path: "inbox/2026-11-25-0920-rim.md" },
  { path: "inbox/2026-11-25-0915-shelf.md" },
  { path: "inbox/2026-11-25-0910-wax.md" },
];

describe("sortQueue", () => {
  it("starts at the tapped row and wraps to the rows above it", () => {
    expect(sortQueue(items, "inbox/2026-11-25-0915-shelf.md").map((i) => i.path)).toEqual([
      "inbox/2026-11-25-0915-shelf.md",
      "inbox/2026-11-25-0910-wax.md",
      "inbox/2026-11-25-0920-rim.md",
    ]);
  });
});
