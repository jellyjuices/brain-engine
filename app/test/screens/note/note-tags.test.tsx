import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetChanges } from "@/lib/sync/changes.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { note, unlockTestVault } from "../../helpers.ts";

const TAGGED = note("projects/garden-shed.md", "Cedar lasts longer than pine. #wood\n", {
  title: "Garden shed",
  type: "Project",
  tags: ["garden"],
});
const PLAIN = note("people/sam-lee.md", "Sam.", { title: "Sam Lee", type: "Person" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  resetChanges();
  await clearStore();
  await putNotes([TAGGED, PLAIN]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("tags and options on a note page", () => {
  it("shows each tag as a chip", async () => {
    render(<NoteRead path={TAGGED.path} />);
    expect(await screen.findByRole("button", { name: "#garden" })).toBeVisible();
    expect(screen.getByRole("button", { name: "#wood" })).toBeVisible();
  });

  it("a chip opens Find with the tag typed", async () => {
    render(<NoteRead path={TAGGED.path} />);
    const chip = await screen.findByRole("button", { name: "#wood" });
    await userEvent.setup({ delay: null }).click(chip);
    await waitFor(() => expect(location.pathname).toBe("/find"));
    expect(new URLSearchParams(location.search).get("q")).toBe("#wood");
  });

  it("a note with no tags has no chips", async () => {
    render(<NoteRead path={PLAIN.path} />);
    await screen.findByRole("button", { name: "Options" });
    expect(screen.queryByRole("button", { name: /^#/ })).toBeNull();
  });

  it("has an Options button and no bottom Add here or Delete", async () => {
    render(<NoteRead path={PLAIN.path} />);
    expect(await screen.findByRole("button", { name: "Options" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add here" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });
});
