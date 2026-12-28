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

  it("skips When for a row with a date", async () => {
    const user = userEvent.setup({ delay: null });
    const result = inboxSheet(capture, "about", { when: "2026-11-20" });
    await tapWhenReady(user, /Fitness/);
    expect(await result).toEqual({ kind: "sort", into: "areas/fitness.md", when: "2026-11-20" });
  });

  it.each(["menu", "about"] as const)(
    "skips About what for a row with a reference, from %s",
    async (start) => {
      const user = userEvent.setup({ delay: null });
      const result = inboxSheet(capture, start, { into: "areas/fitness.md" });
      const taps = { menu: [copy.inbox.sort, copy.common.today], about: [copy.common.today] };
      await taps[start].reduce(
        (before, name) => before.then(() => tapWhenReady(user, name)),
        Promise.resolve(),
      );
      expect(await result).toEqual({ kind: "sort", into: "areas/fitness.md", when: "today" });
    },
  );

  it("goes back from When to About what, so the owner can pick another subject", async () => {
    const user = userEvent.setup({ delay: null });
    const result = inboxSheet(capture, "about", { into: "people/someone.md" });
    await tapWhenReady(user, copy.common.back);
    await tapWhenReady(user, /Fitness/);
    await tapWhenReady(user, copy.common.today);
    expect(await result).toEqual({ kind: "sort", into: "areas/fitness.md", when: "today" });
  });

  it("asks nothing for a row with a date and a reference", async () => {
    const known = { into: "areas/fitness.md", when: "2026-11-20" };
    expect(await inboxSheet(capture, "about", known)).toEqual({ kind: "sort", ...known });
  });

  it("marks a row with a reference done with no About what", async () => {
    const user = userEvent.setup({ delay: null });
    const result = inboxSheet(capture, "menu", { into: "areas/fitness.md", when: "2026-11-20" });
    await tapWhenReady(user, copy.todo.markDone);
    await user.keyboard("Bought both");
    await tapWhenReady(user, copy.todo.markDone);
    expect(await result).toMatchObject({ into: "areas/fitness.md", when: "today", done: true });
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
