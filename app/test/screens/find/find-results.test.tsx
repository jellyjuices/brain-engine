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

  it("shows a person's card before the answer line", async () => {
    const people = [
      note("people/alex.md", "# Notes\n\nSample note text.", { title: "Alex", type: "Person" }),
      note("areas/home.md", "# Notes\n\nAlex called about the sample quote.", { title: "Home" }),
    ];
    render(<FindResults q="alex" notes={people} remote={null} />);
    const links = await screen.findAllByRole("link");
    expect(links.map((link) => link.textContent).slice(1, 3)).toEqual([
      "AlexPerson",
      "Notes Alex called about the sample quote.Home",
    ]);
  });

  it("names an item that waits in Inbox as Inbox, not by its code type", async () => {
    const waiting = [
      note("inbox/2026-11-05-1200-call.md", "Call about the cedar fence", {
        title: "Call about the fence",
        type: "Capture",
      }),
    ];
    render(<FindResults q="fence" notes={waiting} remote={null} />);
    const links = await screen.findAllByRole("link");
    expect(links.at(-1)).toHaveTextContent(/Inbox$/);
    expect(screen.queryByText("Capture")).toBeNull();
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
