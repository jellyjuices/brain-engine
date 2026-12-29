// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { closedCard } from "@/lib/notes/closed-card.ts";
import { foundRows } from "@/lib/notes/found-rows.ts";
import { setPrivateWords, shownAs, shownName } from "@/lib/notes/locks.ts";
import { buildCard } from "@/lib/notes/subject-card.ts";
import { tagFind } from "@/lib/notes/tag-find.ts";
import { localView } from "@/lib/notes/todo-views.ts";
import { locksLine } from "@/screens/settings/settings-text.ts";
import { note, NOW } from "../../helpers.ts";

const HIDDEN = copy.privacy.locked.hiddenTitle;
const FIELDS = { meta: { type: "Topic" } };
const SLEEP = note("topics/sleep.md", "Dr. Osei says to keep the same hour.", {
  ...FIELDS,
  title: "Sleep",
  description: "What Dr. Osei says",
});
const OSEI = note("people/dr-osei.md", "On the third floor.", { ...FIELDS, title: "Dr. Osei" });
const TAGGED = note("topics/mondays.md", "Walked home.", {
  ...FIELDS,
  title: "Mondays",
  tags: ["night-school"],
});
const BROKEN = note("topics/lease.md", "The rent goes up.", { title: "Lease", locked: true });

afterEach(() => setPrivateWords(null));

describe("how a list shows a note", () => {
  it.each([
    ["a word in the title", ["Dr. Osei"], OSEI, { title: HIDDEN, locked: true }],
    ["a word in the text only", ["Dr. Osei"], SLEEP, { title: "Sleep", locked: true }],
    ["a word in a tag only", ["night school"], TAGGED, { title: "Mondays", locked: true }],
    ["no word", ["salary"], SLEEP, { title: "Sleep" }],
    ["an empty word list", [], SLEEP, { title: "Sleep" }],
    ["fields the app cannot read", ["salary"], BROKEN, { title: "Lease", locked: true }],
    ["a word list not read yet", null, BROKEN, { title: HIDDEN, locked: true }],
  ])("%s", (_case, words, shown, expected) => {
    setPrivateWords(words);
    expect(shownName(shown)).toEqual(expected);
  });

  it("the Privacy row counts the locked notes, and says nothing with no word", () => {
    setPrivateWords(["Dr. Osei"]);
    const line = locksLine([SLEEP, OSEI, TAGGED]);
    setPrivateWords([]);
    expect([line, locksLine([SLEEP])]).toEqual(["2 notes locked", undefined]);
  });

  it("a new word list opens a note with no new copy of the note", () => {
    setPrivateWords(["Dr. Osei"]);
    const before = shownAs(SLEEP);
    setPrivateWords(["salary"]);
    expect([before, shownAs(SLEEP)]).toEqual([
      { title: "Sleep", description: "", locked: true },
      { title: "Sleep", description: "What Dr. Osei says" },
    ]);
  });
});

describe("a locked note in the views of other notes", () => {
  it("its to-do and its event still show in To-dos, with the title closed", () => {
    setPrivateWords(["Dr. Osei"]);
    const notes = [
      { ...OSEI, body: "# To-dos\n\n- [ ] Book it · due 2026-11-05\n" },
      note("events/visit.md", "", {
        type: "Event",
        title: "Visit Dr. Osei",
        meta: { type: "Event", date: NOW },
      }),
    ];
    const rows = localView(notes, "today", NOW).map(({ text, noteTitle, path }) => ({
      text,
      noteTitle,
      path,
    }));
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        { text: "Book it", noteTitle: HIDDEN, path: OSEI.path },
        { text: HIDDEN, noteTitle: HIDDEN, path: "events/visit.md" },
      ]),
    );
  });

  it("the card of an open note keeps the link and drops the lines", () => {
    setPrivateWords(["therapy"]);
    const studio = note("projects/studio.md", "# Notes\n", { type: "Project", title: "Studio" });
    const monday = note(
      "topics/monday.md",
      "# Notes\n\n- 2026-11-02 · Therapy, then the [Studio](../projects/studio.md)\n",
      { type: "Topic", title: "Therapy on Monday" },
    );
    const notes = [studio, monday];
    const card = closedCard(buildCard(notes, studio, NOW), notes);
    expect([card.history, card.related.map(({ title }) => title)]).toEqual([[], [HIDDEN]]);
  });

  it("a tag search lists the note and none of its lines", () => {
    setPrivateWords(["therapy"]);
    const tagged = note("topics/week.md", "- Therapy at 4 #health\n", { title: "Week" });
    const { notes, lines } = tagFind([tagged], "#health");
    expect([notes.map(({ path }) => path), lines]).toEqual([[tagged.path], []]);
  });

  it("a locked journal waits in Inbox and never shows as being read", () => {
    setPrivateWords(["therapy"]);
    const journal = note("journal/2026-11-05-monday.md", "Therapy at 4.", {
      type: "Journal",
      title: "A slow Monday",
      meta: { type: "Journal", date: NOW, sorted: false },
    });
    const view = { groups: [], helper: "on" } as unknown as Parameters<typeof foundRows>[1];
    const rows = foundRows([journal], view, new Set());
    expect(rows.map(({ title, state, locked }) => ({ title, state, locked }))).toEqual([
      { title: "A slow Monday", state: "waits", locked: true },
    ]);
  });
});
