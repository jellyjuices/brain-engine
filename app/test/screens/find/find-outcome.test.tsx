import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FindOutcome } from "@/screens/find/find-outcome.tsx";
import { note } from "../../helpers.ts";
import { copy } from "@/content/index.ts";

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
  note("projects/garden-shed.md", "# Plan\n\n- [ ] Buy cedar boards at the yard", {
    title: "Garden shed",
    type: "Project",
  }),
  note("places/corner-cafe.md", "# Notes\n\nGood espresso by the window.", {
    title: "Corner cafe",
  }),
];

afterEach(cleanup);

describe("FindOutcome", () => {
  it("shows a tag result row for a tag query", () => {
    render(
      <FindOutcome q="#garden" notes={notes} state="ready" remote={null} onRetry={() => {}} />,
    );
    expect(screen.getByText(copy.notes.notes)).toBeInTheDocument();
    expect(screen.getByText(copy.notes.lines)).toBeInTheDocument();
  });

  it("shows normal results and no Lines header for a plain query", () => {
    render(<FindOutcome q="garden" notes={notes} state="ready" remote={null} onRetry={() => {}} />);
    expect(screen.queryByText(copy.notes.lines)).not.toBeInTheDocument();
  });
});
