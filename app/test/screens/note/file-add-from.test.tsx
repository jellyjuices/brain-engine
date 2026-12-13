import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { takeAddRequest } from "@/components/add-panel/add-request.ts";
import { FileResults } from "@/screens/note/file-results.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const SHED = "resources/shed-plan.md";
const TITLE = "Shed plan";

function resource() {
  return note(SHED, "Build the shed by May. Ask Sam for the trailer.", {
    type: "Note",
    title: TITLE,
    tags: ["reference"],
    meta: { type: "Note", title: TITLE },
  });
}

async function draw() {
  const shed = resource();
  render(<FileResults note={shed} notes={[shed]} />);
  await waitFor(() =>
    expect(screen.getByRole("button", { name: copy.sort.addFrom(TITLE) })).toBeInTheDocument(),
  );
}

beforeAll(unlockTestVault);

beforeEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

afterEach(() => {
  cleanup();
});

describe("a resource page add button", () => {
  it("shows the Add a to-do from button", async () => {
    await draw();
    expect(
      await screen.findByRole("button", { name: copy.sort.addFrom(TITLE) }),
    ).toBeInTheDocument();
  });

  it("passes from to the add request when tapped", async () => {
    const user = userEvent.setup({ delay: null });
    await draw();
    await user.click(await screen.findByRole("button", { name: copy.sort.addFrom(TITLE) }));
    expect(takeAddRequest()).toEqual({ from: SHED });
  });
});
