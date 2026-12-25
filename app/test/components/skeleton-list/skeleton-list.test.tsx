import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SkeletonList } from "@/components/skeleton-list/skeleton-list.tsx";

afterEach(cleanup);

describe("SkeletonList", () => {
  it("tells a screen reader what loads and hides one row per shape from it", () => {
    render(<SkeletonList shapes={["area", "project", "person"]} label="Loading your notes" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading your notes");
    expect(screen.queryAllByRole("listitem")).toEqual([]);
    expect(screen.getAllByRole("listitem", { hidden: true })).toHaveLength(3);
  });

  it("a second list on the page with no label adds no second status", () => {
    render(<SkeletonList shapes={["event"]} />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
