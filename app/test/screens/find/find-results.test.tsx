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
  note("people/alex.md", "# Notes\n\nSample note text.", { title: "Alex", type: "Person" }),
];
const generated = <p>Answer</p>;

function readPaths() {
  return apiMock.mock.calls.map(([path]) => path).filter((path) => /\/api\/(ask|card)/.test(path));
}

beforeAll(unlockTestVault);
beforeEach(() => apiMock.mockClear());
afterEach(cleanup);

describe("find results for a question", () => {
  it("shows the generated answer before the subject card", async () => {
    render(<FindResults q="who is Alex?" notes={notes} remote={null} generated={generated} />);
    const [card] = await screen.findAllByRole("link", { name: /Alex/ });
    const answer = screen.getByText("Answer");
    expect(answer.compareDocumentPosition(card!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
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

  it("a note in Me has no way to a timeline of its own", async () => {
    const mine = [
      note("me/values.md", "# Intake log\n\n- Slow work", { title: "Values", type: "Lens" }),
    ];
    render(<FindResults q="values" notes={mine} remote={null} />);
    expect(await screen.findByRole("link", { name: /Values/ })).toHaveAttribute(
      "href",
      "/note/me/values.md",
    );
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

  it("shows the top line as the answer, linked to its note, and never the generated one", async () => {
    render(<FindResults q="cedar" notes={notes} remote={null} generated={generated} />);
    const [line] = await screen.findAllByRole("link");
    expect(line).toHaveTextContent("Buy cedar boards at the yardGarden shed");
    expect(line).toHaveAttribute("href", "/note/projects/garden-shed.md");
    expect(screen.queryByText("Answer")).not.toBeInTheDocument();
  });
});

describe("what the find screen reads", () => {
  it.each([
    ["what is cedar", "/api/ask?q=what%20is%20cedar"],
    ["cedar", "/api/card?q=cedar"],
  ])("reads only one route for %s", async (q, path) => {
    history.replaceState(null, "", `/find?q=${encodeURIComponent(q)}`);
    render(<FindScreen />);
    expect(screen.getByRole("searchbox")).toHaveValue(q);
    await waitFor(() => expect(readPaths()).toEqual([path]));
  });
});
