import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FindOutcome } from "@/screens/find/find-outcome.tsx";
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

function hrefOf(words: string) {
  return screen
    .getAllByRole("link")
    .find((link) => link.textContent?.includes(words))
    ?.getAttribute("href");
}

describe("results for a tag", () => {
  it("lists the notes with the tag and the lines with it, each linked to its note", () => {
    render(
      <FindOutcome
        q="#garden"
        notes={notes}
        state="ready"
        remote={null}
        onRetry={() => Promise.resolve("ok")}
      />,
    );
    expect(screen.getByText(copy.notes.notes)).toBeInTheDocument();
    expect(screen.getByText(copy.notes.lines)).toBeInTheDocument();
    expect([hrefOf("Home"), hrefOf("Buy cedar")]).toEqual([
      noteHref("areas/home.md"),
      noteHref("projects/shed.md"),
    ]);
  });

  it("shows nothing found when no tag matches", () => {
    render(<TagResults q="#nothing" notes={notes} />);
    expect(screen.getByText(copy.common.nothingFound)).toBeInTheDocument();
  });
});
