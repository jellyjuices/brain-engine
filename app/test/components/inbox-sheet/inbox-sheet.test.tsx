import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { inboxSheet } from "@/components/inbox-sheet/inbox-sheet.tsx";
import { fixture, note, tapWhenReady } from "../../helpers.ts";
import { copy } from "@/content/index.ts";

vi.mock("@/hooks/use-notes.ts", () => ({ useNotes: () => fixture() }));

const capture = note("inbox/2026-11-06-1138-get-mace-kettlebell.md", "Get mace & kettlebell", {
  type: "Capture",
  title: "Get mace & kettlebell",
});

describe("inbox sheet", () => {
  it("sorts a capture into a subject for today", async () => {
    const user = userEvent.setup({ delay: null });
    const result = inboxSheet(capture);
    await tapWhenReady(user, copy.inbox.sort);
    await tapWhenReady(user, /Fitness/);
    await tapWhenReady(user, copy.common.today);
    expect(await result).toEqual({ kind: "sort", into: "areas/fitness.md", when: "today" });
  });

  it("marks a capture done, then asks where it goes", async () => {
    const user = userEvent.setup({ delay: null });
    const result = inboxSheet(capture);
    await tapWhenReady(user, copy.todo.markDone);
    await user.keyboard("Bought both");
    await tapWhenReady(user, copy.todo.markDone);
    await tapWhenReady(user, /Fitness/);
    expect(await result).toEqual({
      kind: "sort",
      into: "areas/fitness.md",
      when: "today",
      done: true,
      happened: "Bought both",
    });
  });
});
