import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FindResults } from "@/screens/find/find-results.tsx";
import { note } from "../../helpers.ts";

const notes = [
  note("projects/garden-shed.md", "# Plan\n\n- [ ] Buy cedar boards at the yard", {
    title: "Garden shed",
    type: "Project",
  }),
  note("places/corner-cafe.md", "# Notes\n\nGood espresso by the window.", {
    title: "Corner cafe",
  }),
];

afterEach(cleanup);

describe("find results", () => {
  it("shows the top line as the answer, linked to its note", async () => {
    render(<FindResults q="cedar" notes={notes} remote={null} />);
    const [answer] = await screen.findAllByRole("link");
    expect(answer).toHaveTextContent("Buy cedar boards at the yardGarden shed");
    expect(answer).toHaveAttribute("href", expect.stringContaining("garden-shed"));
  });

  it("shows View timeline, then a person's card, then the answer line", async () => {
    const people = [
      note("people/alex.md", "# Notes\n\nSample note text.", { title: "Alex", type: "Person" }),
      note("areas/home.md", "# Notes\n\nAlex called about the sample quote.", { title: "Home" }),
    ];
    render(<FindResults q="alex" notes={people} remote={null} />);
    await screen.findByRole("link", { name: /Person/ });
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent).slice(0, 3)).toEqual([
      "View timelineAlex",
      "AlexPerson",
      "Notes Alex called about the sample quote.Home",
    ]);
  });

  it("clamps a long answer title to two lines", async () => {
    const long = [
      note("projects/long.md", `# Plan\n\n- [ ] Buy cedar ${"boards ".repeat(40)}`, {
        title: "Long",
      }),
    ];
    render(<FindResults q="cedar" notes={long} remote={null} />);
    const [answer] = await screen.findAllByRole("link");
    const title = answer?.querySelector("span span");
    expect(title?.className).toMatch(/clamp/);
  });

  it("finds a typo on the device", async () => {
    render(<FindResults q="espreso" notes={notes} remote={null} />);
    const links = await screen.findAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toContain("/note/places/corner-cafe.md");
  });
});
