import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { dateWithYear } from "@/lib/notes/model.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { note, unlockTestVault } from "../../helpers.ts";

const PATH = "me/values.md";
const OLD = "I only feel useful when I am busy";
const NEW = "A slow week is when my best glazes happen";
const BODY = `# What we know\n\n- I like slow work\n\n# Intake log\n\n## 2026-12-06\n\n- ${NEW} ([raw](../sources/intake/2026-12-06.md)) · revisits 1a2b3c4d · changed · by claude\n  - In their words: "it felt easy"\n`;
const REPLY = {
  notes: [
    {
      path: PATH,
      title: "Values",
      answers: [
        {
          newest: {
            id: "9f8e7d6c",
            date: "2026-12-06",
            text: NEW,
            quote: "it felt easy",
            raw: "sources/intake/2026-12-06.md",
          },
          older: [{ id: "1a2b3c4d", date: "2025-10-02", text: OLD }],
        },
      ],
    },
  ],
};

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes([note(PATH, BODY, { title: "Values", type: "Lens" })]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function draw(online: boolean) {
  vi.stubGlobal("fetch", async (url: string) => {
    if (online && url === "/api/intake/answers") return new Response(JSON.stringify(REPLY));
    throw new TypeError(`offline ${url}`);
  });
  render(<NoteRead path={PATH} />);
}

it("shows the older answer under its newer one, with the quote and raw link of that answer", async () => {
  draw(true);
  const older = await screen.findByText(OLD);
  const entry = older.closest("li")!;
  expect(entry.textContent).toBe(
    [
      `${NEW} (raw)`,
      dateWithYear("2026-12-06"),
      copy.ask.inTheirWords("it felt easy"),
      OLD,
      copy.ask.earlierAnswer(dateWithYear("2025-10-02")),
    ].join(""),
  );
  expect(within(entry).getByRole("link", { name: copy.ask.raw })).toHaveAttribute(
    "href",
    "/note/sources/intake/2026-12-06.md",
  );
  expect(screen.queryByText(/revisits|1a2b3c4d|9f8e7d6c/)).not.toBeInTheDocument();
});

it("shows the Intake log of the note as it is when the home server is out of reach", async () => {
  draw(false);
  expect(await screen.findByRole("heading", { name: "Intake log" })).toBeInTheDocument();
});
