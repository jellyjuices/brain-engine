// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyTodoEdit, type TodoEdit } from "@/lib/sync/todo-edit.ts";
import { NOW, note } from "../../helpers.ts";

const DANA = "[Dana](../people/dana-cole.md)";
const shed = note(
  "projects/garden-shed.md",
  `# To-dos\n\n- [x] Order boards · done 2026-11-04\n- [ ] Ask ${DANA} about tiles · due 2026-11-09 · check\n- [ ] Oil the hinges · due 2026-11-09 · every week\n`,
  { title: "Garden shed", type: "Project" },
);
const home = note("areas/home/house.md", "# Notes\n\nOld roof.\n", { title: "House" });
const goal = note("goals/dry-shed.md", "", { title: "A dry [shed]", type: "Goal" });
const TILES = `Ask ${DANA} about tiles`;

function bodies(text: string, edit: TodoEdit) {
  return applyTodoEdit(shed, text, edit, NOW)?.notes.map(({ path, body }) => [path, body]);
}

describe("one edit of a to-do on the local copy", () => {
  it("all five fields change in one step, and the links still point to their notes", () => {
    const edit = {
      text: `Ask ${DANA} about slate`,
      priority: "high" as const,
      when: "2026-11-20",
      toward: goal,
      into: home,
    };
    expect(bodies(TILES, edit)).toEqual([
      [
        shed.path,
        "# To-dos\n\n- [x] Order boards · done 2026-11-04\n- [ ] Oil the hinges · due 2026-11-09 · every week\n",
      ],
      [
        home.path,
        "# Notes\n\nOld roof.\n\n# To-dos\n\n- [ ] Ask [Dana](../../people/dana-cole.md) about slate · toward [A dry shed](../../goals/dry-shed.md) · due 2026-11-20 · priority high\n",
      ],
    ]);
  });

  it.each([
    ["a new day keeps the repeat", { when: "2026-11-12" }, "due 2026-11-12 · every week"],
    ["today writes the date of today", { when: "today" }, `due ${NOW} · every week`],
    ["someday takes the date away", { when: "someday" }, "every week · someday"],
  ])("a repeating to-do: %s", (_name, edit, tokens) => {
    expect(bodies("Oil the hinges", edit)?.[0]?.[1]).toContain(
      `- [ ] Oil the hinges · ${tokens}\n`,
    );
  });

  it.each([
    ["a to-do that is not in the note any more", "Paint the door", { text: "Paint it" }],
    ["an empty text", TILES, { text: " ", priority: "high" as const }],
    ["a new date on a done to-do", "Order boards", { when: "2026-11-20" }],
  ])("%s changes nothing", (_name, text, edit) => {
    expect(applyTodoEdit(shed, text, edit, NOW)).toBeNull();
  });
});
