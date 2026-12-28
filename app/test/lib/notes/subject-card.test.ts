// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildCard } from "@/lib/notes/subject-card.ts";
import { note, NOW } from "../../helpers.ts";

const omar = note("people/omar.md", "", { title: "Omar", type: "Person" });
const goal = note("goals/run-far.md", "", { title: "Run far", type: "Goal" });
const decision = note("decisions/which-shed.md", "", { title: "Which shed", type: "Decision" });

const SHED = "projects/garden-shed.md";
const shedLink = "[Garden shed](../projects/garden-shed.md)";
const shed = note(
  SHED,
  "# To-dos\n\n- [ ] Order cedar boards · due 2026-11-12 · priority high\n- [ ] Sweep the floor 2026-11-20 · every week\n- [x] Clear the site · done 2026-11-01\n\n# Notes\n\n- 2026-09-02 · Got the permit\n",
  { title: "Garden shed", type: "Project" },
);
const home = note(
  "areas/home.md",
  `# To-dos\n\n- [ ] Call the roofer · re ${shedLink}\n- [ ] Buy milk\n`,
  { title: "Home", type: "Area" },
);
const oldPlans = note("areas/old-plans.md", `# To-dos\n\n- [ ] Old idea · re ${shedLink}\n`, {
  title: "Old plans",
  type: "Area",
  status: "deprecated",
});
const wood = note(
  "topics/wood.md",
  `# To-dos\n\n- [x] Pick the wood · re ${shedLink} · done 2026-10-20\n- [x] Buy a saw · done 2026-10-21\n\n# Notes\n\n- 2026-10-15 · Cedar suits the ${shedLink}\n- 2026-10-16 · Pine is cheap\n`,
  { title: "Wood", type: "Topic" },
);
const visit = note("events/site-visit.md", `Meet at the ${shedLink}.\n`, {
  title: "Site visit",
  type: "Event",
  meta: { date: "2026-11-10", status: "upcoming" },
});

describe("buildCard", () => {
  it("lists people as relations, and goals and decisions as related notes", () => {
    const linked = note(
      SHED,
      "# People\n\n- [Omar](../people/omar.md) · builder · since 2025\n\n# Goals\n\n- [Run far](../goals/run-far.md)\n\n# Decisions\n\n- [Which shed](../decisions/which-shed.md)\n",
      { title: "Garden shed", type: "Project" },
    );
    const card = buildCard([linked, omar, goal, decision], linked, NOW);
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

  it("lists its own open to-dos and those that name it, once each, with their parts", () => {
    const card = buildCard([shed, home, oldPlans], shed, NOW);
    expect(card.todo).toEqual([
      {
        text: "Order cedar boards",
        path: SHED,
        noteTitle: "Garden shed",
        due: "2026-11-12",
        priority: "high",
        ref: `${SHED}::Order cedar boards`,
      },
      {
        text: "Sweep the floor 2026-11-20",
        path: SHED,
        noteTitle: "Garden shed",
        due: "2026-11-20",
        every: "week",
        ref: `${SHED}::Sweep the floor 2026-11-20`,
      },
      {
        text: "Call the roofer",
        path: "areas/home.md",
        noteTitle: "Home",
        ref: "areas/home.md::Call the roofer",
      },
    ]);
  });

  it("picks the soonest event or dated to-do as next", () => {
    expect(buildCard([shed, home, visit], shed, NOW).next).toEqual({
      date: "2026-11-10",
      text: "Site visit",
      path: "events/site-visit.md",
    });
    expect(buildCard([shed, home, visit], shed, "2026-11-11").next?.text).toBe(
      "Order cedar boards",
    );
  });

  it("shows the newest dated lines and done to-dos about it as history", () => {
    const card = buildCard([shed, wood], shed, NOW);
    expect(card.history).toEqual([
      { date: "2026-11-01", text: "Done: Clear the site", path: SHED },
      { date: "2026-10-20", text: "Done: Pick the wood", path: "topics/wood.md" },
      {
        date: "2026-10-15",
        text: `Cedar suits the ${shedLink}`,
        path: "topics/wood.md",
      },
    ]);
  });
});
