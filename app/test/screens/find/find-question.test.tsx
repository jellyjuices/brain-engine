import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { FindScreen } from "@/screens/find/find.tsx";
import { FindResults } from "@/screens/find/find-results.tsx";
import { note, unlockTestVault } from "../../helpers.ts";

const apiMock = vi.hoisted(() =>
  vi.fn(async (_path: string) => ({ ok: true, status: 200, data: {} })),
);
vi.mock("@/lib/sync/api.ts", () => ({ api: apiMock }));

const notes = [
  note("projects/garden-shed.md", "# Plan\n\n- [ ] Buy cedar boards at the yard", {
    title: "Garden shed",
    type: "Project",
  }),
  note("people/alex.md", "# Notes\n\n- 2026-11-02 · Moved to a new flat.\n", {
    title: "Alex",
    type: "Person",
  }),
];
const generated = <p>Answer</p>;

function readPaths() {
  return apiMock.mock.calls.map(([path]) => path).filter((path) => /\/api\/(ask|card)/.test(path));
}

beforeAll(unlockTestVault);
beforeEach(() => apiMock.mockClear());
afterEach(cleanup);

describe("find results for a question", () => {
  it("shows View timeline, then the generated answer, then the subject card", async () => {
    render(<FindResults q="who is Alex?" notes={notes} remote={null} generated={generated} />);
    const card = await screen.findByRole("link", { name: /Alex.*Person/ });
    const timeline = screen.getByRole("link", { name: /View timeline/ });
    const answer = screen.getByText("Answer");
    expect(timeline).toHaveAttribute("href", "/timeline/people/alex.md");
    expect(answer.compareDocumentPosition(timeline)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
    expect(answer.compareDocumentPosition(card)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("lists the note of a subject with an empty card when nothing else is found", async () => {
    const sam = note("people/sam.md", "Friend.", { title: "Sam", type: "Person" });
    render(<FindResults q="who is Sam?" notes={[sam]} remote={null} />);
    const row = await screen.findByRole("link", { name: /Sam.*Person/ });
    expect(row).toHaveAttribute("href", "/note/people/sam.md");
  });

  it("shows the note and no answer line", async () => {
    render(<FindResults q="what is cedar" notes={notes} remote={null} generated={generated} />);
    expect(await screen.findByText(copy.notes.notes)).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("shows the generated answer alone when no note is found", async () => {
    render(<FindResults q="what is zzqxv" notes={[]} remote={null} generated={generated} />);
    expect(await screen.findByText("Answer")).toBeInTheDocument();
    expect(screen.queryByText(copy.common.nothingFound)).not.toBeInTheDocument();
  });

  it("says nothing was found with no note and no generated answer", async () => {
    render(<FindResults q="what is zzqxv" notes={[]} remote={null} />);
    expect(await screen.findByText(copy.common.nothingFound)).toBeInTheDocument();
  });
});

describe("find results for a plain search", () => {
  it("shows the answer line and never the generated answer", async () => {
    render(<FindResults q="cedar" notes={notes} remote={null} generated={generated} />);
    const [line] = await screen.findAllByRole("link");
    expect(line).toHaveTextContent("Buy cedar boards at the yardGarden shed");
    expect(screen.queryByText("Answer")).not.toBeInTheDocument();
  });
});

describe("what the find screen reads", () => {
  it.each([
    ["what is cedar", "/api/ask?q=what%20is%20cedar"],
    ["should I call Sam", "/api/ask?q=should%20I%20call%20Sam"],
    ["cedar", "/api/card?q=cedar"],
  ])("reads only one route for %s", async (q, path) => {
    history.replaceState(null, "", `/find?q=${encodeURIComponent(q)}`);
    render(<FindScreen />);
    await waitFor(() => expect(readPaths()).toEqual([path]));
  });
});
