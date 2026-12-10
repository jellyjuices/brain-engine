import { describe, expect, it } from "vitest";
import { checkItems, freshDraft, movedTo, subjectMove } from "@/lib/notes/found-check.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { note } from "../../helpers.ts";
import { FACT_ID, TODO_ID, home, money, park, sam, splitGroup } from "../../found-helpers.ts";

const looseThing = note("things/lease.md", "# Notes\n", {
  type: "Thing",
  title: "Lease",
  meta: { type: "Thing", areas: ["made-up-area"] },
});

describe("Sort subject tags", () => {
  it("gives each subject its kind icon and its area colour", () => {
    const [todo, fact] = checkItems(splitGroup(), freshDraft(1), [sam, park]);
    expect(todo?.tag).toEqual({ look: typeLook("Person"), tint: "relationships" });
    expect(fact?.tag).toEqual({ look: typeLook("Place"), tint: "health" });
  });

  it("colours an area subject with its own colour", () => {
    const draft = movedTo(freshDraft(1), TODO_ID, subjectMove(money));
    const [todo] = checkItems(splitGroup(), draft, [sam, park, money, home]);
    expect(todo?.place).toBe("Money");
    expect(todo?.tag).toEqual({ look: typeLook("Area"), tint: "money" });
  });

  it("stays grey when the subject has no area colour", () => {
    const draft = movedTo(freshDraft(1), FACT_ID, subjectMove(looseThing));
    const [, fact] = checkItems(splitGroup(), draft, [sam, park, looseThing]);
    expect(fact?.tag).toEqual({ look: typeLook("Thing") });
  });

  it("shows a new subject grey with the icon of its kind", () => {
    const draft = movedTo(freshDraft(1), TODO_ID, { type: "Project", name: "Fanfiction" });
    const [todo] = checkItems(splitGroup(), draft, [sam, park]);
    expect(todo?.fresh).toBe(true);
    expect(todo?.tag).toEqual({ look: typeLook("Project") });
  });
});
