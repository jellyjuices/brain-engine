import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { recentSearches } from "@/lib/notes/recent-searches.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { closeSheets } from "../../close-sheets.ts";
import { endScreenTest, note, unlockTestVault } from "../../helpers.ts";
import { reply, resetShell } from "../../shell/shell-setup.tsx";
import { openApp, pressBack, resizeTo, SMALL, TWO_PARTS } from "../../shell/split/wide-shell.tsx";

const CEDAR = note("topics/cedar.md", "Cedar weathers well.", {
  type: "Topic",
  title: "Cedar",
});
const SHED = note("projects/garden-shed.md", "Buy cedar boards. #yard", {
  type: "Project",
  title: "Garden shed",
});

function searchBox() {
  return screen.findByRole("searchbox", { name: copy.notes.searchPlaceholder });
}

function row(name: string) {
  const list = within(screen.getByRole("region", { name: copy.nav.search }));
  return list.findByRole("link", { name: new RegExp(name, "u") });
}

async function opened(title: string) {
  const part = within(await screen.findByRole("region", { name: copy.notes.findResult }));
  return part.findByRole("heading", { level: 1, name: title });
}

function address() {
  const params = new URLSearchParams(location.search);
  return [params.get("q"), params.get("open")];
}

async function search(words: string) {
  const user = userEvent.setup({ delay: null });
  openApp(TWO_PARTS, "/find");
  await user.type(await searchBox(), words);
  return user;
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.startsWith("/api/ask")) return reply(200, { lines: [] });
      throw new TypeError("offline");
    }),
  );
  await clearStore();
  await putNotes([CEDAR, SHED]);
});

afterEach(async () => {
  await endScreenTest();
  await closeSheets();
  resetShell();
  localStorage.clear();
  resizeTo(64);
});

describe("Search in two parts", () => {
  it("the first result opens while the words are typed, and nothing is remembered", async () => {
    await search("cedar");
    expect(await opened("Cedar")).toBeVisible();
    expect(await row("Cedar")).toHaveAttribute("aria-current", "page");
    const part = within(screen.getByRole("region", { name: copy.notes.findResult }));
    expect(part.queryByRole("button", { name: copy.common.back })).toBeNull();
    expect(address()).toEqual(["cedar", null]);
    expect(await recentSearches()).toEqual([]);
  });

  it("a pick opens that result and is remembered, and one back returns to the first", async () => {
    const user = await search("cedar");
    await user.click(await row("Garden shed"));
    expect(await opened("Garden shed")).toBeVisible();
    expect(address()).toEqual(["cedar", SHED.path]);
    await waitFor(async () => expect(await recentSearches()).toEqual(["cedar"]));
    await pressBack();
    expect(await opened("Cedar")).toBeVisible();
    expect(await searchBox()).toHaveValue("cedar");
  });

  it("a question shows its answer beside the list", async () => {
    await search("what is cedar?");
    expect(await opened("what is cedar?")).toBeVisible();
    expect(await row("Cedar")).toBeVisible();
  });

  it("a tag search opens nothing until a pick, which stays beside the list", async () => {
    const user = await search("#yard");
    const [first] = await screen.findAllByRole("link", { name: /Garden shed|Buy cedar/u });
    expect(screen.queryByRole("region", { name: copy.notes.findResult })).toBeNull();
    await user.click(first!);
    expect(await opened("Garden shed")).toBeVisible();
    expect(location.pathname).toBe("/find");
  });

  it("with no result the list says so and nothing opens", async () => {
    await search("zzqxv");
    expect(await screen.findByText(copy.common.nothingFound)).toBeVisible();
    expect(screen.queryByRole("region", { name: copy.notes.findResult })).toBeNull();
  });
});

describe("Search on a small screen", () => {
  it("typed words stay out of the address and a result opens its note", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(SMALL, "/find");
    await user.type(await searchBox(), "boards");
    expect(location.search).toBe("");
    const [found] = await screen.findAllByRole("link", { name: /Garden shed/u });
    await user.click(found!);
    expect(location.pathname).toBe(`/note/${SHED.path}`);
  });
});
