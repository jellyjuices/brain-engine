import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import type { Changes } from "@/lib/sync/changes-api.ts";

const reply = {
  current: null as
    | {
        ok: true;
        status: number;
        data: Changes;
      }
    | {
        ok: false;
        offline: boolean;
        status?: number;
        error?: string;
      }
    | null,
};

const notesRef = vi.hoisted(() => ({ current: [] as never[] }));

const apiMock = vi.hoisted(() => vi.fn(async () => reply.current));

vi.mock("@/lib/sync/api.ts", () => ({
  api: apiMock,
}));

vi.mock("@/hooks/use-notes.ts", () => ({
  useNotes: () => notesRef.current,
}));

describe("TimelineLink", () => {
  beforeEach(() => {
    reply.current = null;
    notesRef.current = [];
    apiMock.mockClear();
  });

  afterEach(cleanup);

  it("shows the sub text and no loading when sub is given", () => {
    render(<TimelineLink path="people/sam-okafor.md" sub="Sam Okafor" />);
    expect(screen.getByRole("link", { name: "View timeline Sam Okafor" })).toHaveAttribute(
      "href",
      "/timeline/people/sam-okafor.md",
    );
    expect(screen.getByText("Sam Okafor")).toBeTruthy();
  });

  it("shows the new count when after is greater than zero", async () => {
    reply.current = { ok: true, status: 200, data: { lines: [], since: "", after: 3 } };
    render(<TimelineLink path="people/sam-okafor.md" />);
    await vi.waitFor(() => {
      expect(screen.getByText("3 new since you last wrote")).toBeTruthy();
    });
  });

  it("shows no sub text when after is zero", async () => {
    reply.current = { ok: true, status: 200, data: { lines: [], since: "", after: 0 } };
    render(<TimelineLink path="people/sam-okafor.md" />);
    await vi.waitFor(() => {
      expect(screen.getByRole("link", { name: "View timeline" })).toBeTruthy();
    });
    expect(screen.queryByText("Nothing new since you last wrote")).toBeNull();
  });

  it("reads nothing when sub is given", () => {
    render(<TimelineLink path="people/sam-okafor.md" sub="Sam Okafor" />);
    expect(apiMock).not.toHaveBeenCalled();
  });
});
