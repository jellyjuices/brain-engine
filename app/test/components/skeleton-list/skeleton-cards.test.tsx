import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SkeletonCards } from "@/components/skeleton-list/skeleton-cards.tsx";

afterEach(cleanup);

describe("SkeletonCards", () => {
  it("tells a screen reader what loads and hides the empty cards from it", () => {
    render(<SkeletonCards count={4} label="Loading your plugins" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading your plugins");
    expect(screen.queryAllByRole("listitem")).toEqual([]);
    expect(screen.getAllByRole("listitem", { hidden: true })).toHaveLength(4);
  });
});
