import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TagResults } from "@/screens/find/tag-results.tsx";
import { note } from "../../helpers.ts";
import { copy } from "@/content/index.ts";
import { noteHref } from "@/lib/notes/model.ts";

const notes = [
  note(
    "projects/shed.md",
    "- [ ] Weeding the #garden beds\n- [ ] Buy cedar #Garden\n- fact · cedar lasts #wood",
    {
      title: "Shed",
    },
  ),
  note("areas/home.md", "Nothing here", {
    title: "Home",
    tags: ["Garden"],
  }),
  note("areas/car.md", "- [ ] Oil #car"),
];

afterEach(cleanup);

describe("TagResults", () => {
  it("shows the Home row under the Notes header", () => {
    render(<TagResults q="#garden" notes={notes} />);
    expect(screen.getByText(copy.notes.notes)).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    const homeLink = links.find((l) => l.textContent?.includes("Home"));
    expect(homeLink).toBeDefined();
    expect(homeLink?.getAttribute("href")).toBe(noteHref("areas/home.md"));
  });

  it("the Buy cedar line row links to the shed note", () => {
    render(<TagResults q="#garden" notes={notes} />);
    const links = screen.getAllByRole("link");
    const cedarLink = links.find((l) => l.textContent?.includes("Buy cedar"));
    expect(cedarLink).toBeDefined();
    expect(cedarLink?.getAttribute("href")).toBe(noteHref("projects/shed.md"));
  });

  it("shows Lines header when only a list line matches", () => {
    const onlyLines = [
      note(
        "projects/shed.md",
        "- [ ] Weeding the #garden beds\n- [ ] Buy cedar #Garden\n- fact · cedar lasts #wood",
        {
          title: "Shed",
        },
      ),
    ];
    render(<TagResults q="#garden" notes={onlyLines} />);
    expect(screen.getByText(copy.notes.lines)).toBeInTheDocument();
    expect(screen.queryByText(copy.notes.notes)).not.toBeInTheDocument();
  });

  it("shows nothing found when no tag matches", () => {
    render(<TagResults q="#nothing" notes={notes} />);
    expect(screen.getByText(copy.common.nothingFound)).toBeInTheDocument();
  });
});
