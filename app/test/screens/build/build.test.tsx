import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { BuildScreen } from "@/screens/build/build.tsx";
import { copy } from "@/content/index.ts";
import { fixture, unlockTestVault } from "../../helpers.ts";

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open(kind: string) {
  history.pushState({}, "", `/build/${kind}`);
  render(<BuildScreen />);
  await screen.findByRole("heading", { level: 2 });
}

describe("Build screen", () => {
  it("a kind that does not exist goes to the Add page", async () => {
    history.pushState({}, "", "/build/robot");
    render(<BuildScreen />);
    await waitFor(() => expect(location.pathname).toBe("/add"));
  });

  it("shows a way back while the notes load", async () => {
    history.pushState({}, "", "/build/person");
    render(<BuildScreen />);
    expect(screen.getByRole("status")).toHaveTextContent(copy.states.yourNotes);
    expect(screen.getByRole("button", { name: copy.common.back })).toBeVisible();
    await screen.findByRole("heading", { level: 2 });
  });

  it("a new person starts at step 1 of 3 and cannot add without a name", async () => {
    const user = userEvent.setup({ delay: null });
    await open("person");
    expect(screen.getByRole("heading", { name: copy.sort.nameQuestion.person })).toBeVisible();
    expect(screen.getByText(copy.sort.stepOf(1, 3))).toBeVisible();
    const add = screen.getByRole("button", { name: copy.sort.addKind.person });
    expect(add).toBeDisabled();
    await user.type(screen.getByLabelText(copy.add.name), "Riley Chen");
    expect(add).toBeEnabled();
  });

  it("marks the footer for the toast on steps 2 and 3, where Skip is above the button", async () => {
    const user = userEvent.setup({ delay: null });
    await open("person");
    function marked() {
      return document.querySelector("footer[data-skip-above]") !== null;
    }
    expect(marked()).toBe(false);
    await user.type(screen.getByLabelText(copy.add.name), "Alex");
    await user.click(screen.getByRole("button", { name: copy.sort.addKind.person }));
    await screen.findByText(copy.sort.stepOf(2, 3));
    expect(marked()).toBe(true);
    await user.click(screen.getByRole("button", { name: copy.sort.skip }));
    await screen.findByText(copy.sort.stepOf(3, 3));
    expect(marked()).toBe(true);
  });

  it("a new place asks for a name only, with no birthday", async () => {
    await open("place");
    expect(screen.getByRole("heading", { name: copy.sort.nameQuestion.place })).toBeVisible();
    expect(screen.queryByText(copy.add.birthdayOptional)).toBeNull();
  });
});
