import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { InlineText } from "@/components/markdown/inline-text.tsx";
import { inline } from "@/lib/notes/markdown.ts";

afterEach(cleanup);

const LINE = "Call [Alex](../people/alex.md) about [Sample place](fitness.md)";

describe("person mention", () => {
  it("a link to a person note reads @Name and opens that note", () => {
    render(<InlineText tokens={inline(LINE, "areas/fitness.md")} />);
    expect(screen.getByRole("link", { name: "@Alex" })).toHaveAttribute(
      "href",
      "/note/people/alex.md",
    );
  });

  it("a link to a note that is not a person keeps its name with no @", () => {
    render(<InlineText tokens={inline(LINE, "areas/fitness.md")} />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "@Alex",
      "Sample place",
    ]);
  });
});
