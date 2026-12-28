// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildCard } from "@/lib/notes/subject-card.ts";
import { note, NOW } from "../../helpers.ts";

const omar = note("people/omar.md", "", { title: "Omar", type: "Person" });
const goal = note("goals/run-far.md", "", { title: "Run far", type: "Goal" });
const decision = note("decisions/which-shed.md", "", { title: "Which shed", type: "Decision" });

describe("buildCard", () => {
  it("lists people as relations, and goals and decisions as related notes", () => {
    const shed = note(
      "projects/garden-shed.md",
      "# People\n\n- [Omar](../people/omar.md) · builder · since 2025\n\n# Goals\n\n- [Run far](../goals/run-far.md)\n\n# Decisions\n\n- [Which shed](../decisions/which-shed.md)\n",
      { title: "Garden shed", type: "Project" },
    );
    const card = buildCard([shed, omar, goal, decision], shed, NOW);
    expect(card.relations).toEqual([
      {
        direction: "out",
        path: "people/omar.md",
        title: "Omar",
        heading: "People",
        role: "builder",
        time: "since 2025",
      },
    ]);
    expect(card.related.map((r) => r.title)).toEqual(["Run far", "Which shed"]);
  });
});
