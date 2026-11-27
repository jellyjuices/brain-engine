import { hasKey, resetVault, unlockWithPassword } from "@/lib/lock/vault.ts";
import { toStored, type StoredNote } from "@/lib/notes/model.ts";
import { replaceAll } from "@/lib/storage/store.ts";

export const MAYA_PATH = "people/maya-chen.md";
export const MONEY_PATH = "areas/money.md";

const MOCK_PASSWORD = "one editor mock";

function mockNote(path: string, title: string, type: string, tags: string[], body = "") {
  return toStored({ path, title, type, tags, body, modified: "2026-11-20", hash: `mock-${path}` });
}

const MAYA_BODY = [
  "# Notes",
  "",
  "- 2026-11-20 · Coffee at [Pilot Coffee](../places/pilot-coffee.md). She starts at the clinic in January.",
  "- 2026-11-02 · Lent me _The Overstory_. Give it back by Christmas.",
  "- 2026-10-14 · Helped me set up the budget sheet for [Money](../areas/money.md).",
].join("\n");

const MONEY_BODY = [
  "# What this covers",
  "",
  "Rent, bills, savings and the car loan.",
  "",
  "# Now",
  "",
  "- Pay down the [Car loan](../things/car-loan.md) before June.",
  "- Keep **three months** of rent in savings.",
  "",
  "# Notes",
  "",
  "- 2026-11-18 · Rent goes up 3% in February.",
].join("\n");

export const MOCK_NOTES: StoredNote[] = [
  mockNote(MAYA_PATH, "Maya Chen", "Person", ["friends"], MAYA_BODY),
  mockNote(MONEY_PATH, "Money", "Area", ["money"], MONEY_BODY),
  mockNote("people/jordan-park.md", "Jordan Park", "Person", ["family"]),
  mockNote("people/priya-shah.md", "Priya Shah", "Person", ["work"]),
  mockNote("places/pilot-coffee.md", "Pilot Coffee", "Place", ["friends"]),
  mockNote("things/car-loan.md", "Car loan", "Thing", ["money", "savings"]),
  mockNote("areas/health.md", "Health", "Area", ["health"]),
  mockNote("areas/home.md", "Home", "Area", ["home"]),
  mockNote("topics/reading.md", "Reading", "Topic", ["reading", "books"]),
];

export function mockNoteAt(path: string): StoredNote {
  const found = MOCK_NOTES.find((n) => n.path === path);
  if (!found) throw new Error(`No mock note at ${path}`);
  return found;
}

export async function seedNotes() {
  if (!hasKey() && (await unlockWithPassword(MOCK_PASSWORD)) === "wrong") {
    await resetVault();
    await unlockWithPassword(MOCK_PASSWORD);
  }
  await replaceAll(MOCK_NOTES);
}
