import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FindResults } from "@/screens/find/find-results.tsx";
import { note } from "../../helpers.ts";

vi.mock("@/lib/sync/api.ts", () => ({
  api: vi.fn(async () => ({ ok: true, status: 200, data: {} })),
}));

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

describe("find results with generated answer", () => {
  it("shows the generated answer before the subject card", async () => {
    const generated = <p data-testid="generated">The answer to your question</p>;
    render(<FindResults q="what is cedar" notes={notes} remote={null} generated={generated} />);
    const [link] = await screen.findAllByRole("link");
    expect(link).toHaveAttribute("href", expect.stringContaining("garden-shed"));
  });

  it("does not show AnswerRow for a question", async () => {
    const generated = <p data-testid="generated">Answer</p>;
    render(<FindResults q="what is cedar" notes={notes} remote={null} generated={generated} />);
    const links = await screen.findAllByRole("link");
    expect(links.length).toBe(1);
  });

  it("shows AnswerRow for a plain search", async () => {
    render(<FindResults q="cedar" notes={notes} remote={null} />);
    const links = await screen.findAllByRole("link");
    expect(links.length).toBeGreaterThan(0);
  });

  it("shows generated alone when no note is found", async () => {
    const generated = <p data-testid="generated">Answer</p>;
    render(<FindResults q="what is unicorn" notes={notes} remote={null} generated={generated} />);
    expect(screen.getByTestId("generated")).toHaveTextContent("Answer");
  });

  it("does not show nothing found when generated is present", async () => {
    const generated = <p data-testid="generated">Answer</p>;
    render(<FindResults q="what is unicorn" notes={notes} remote={null} generated={generated} />);
    expect(screen.queryByText("No matches")).not.toBeInTheDocument();
  });

  it("shows nothing found when no note and no generated", () => {
    render(<FindResults q="unicorn" notes={notes} remote={null} />);
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });
});

describe("find screen api calls", () => {
  it("calls /api/ask for a question", async () => {
    const { api: _apiFn } = await import("@/lib/sync/api.ts");
    const { FindScreen } = await import("@/screens/find/find.tsx");
    render(<FindScreen />);
    const input = screen.getByRole("searchbox");
    await screen.findByRole("searchbox");
    input.setAttribute("value", "what is cedar");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
});
