import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it } from "vitest";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { HOME, startRouter, stopRouter } from "@/lib/platform/router.ts";

beforeEach(() => {
  history.replaceState(null, "", HOME);
  startRouter();
});

afterEach(stopRouter);

function openDraft(keepOpen = () => false) {
  let answer: Promise<string | null> = Promise.resolve(null);
  act(() => {
    answer = openSheet<string>(
      "Edit the to-do",
      () => <p>Call the clinic</p>,
      undefined,
      (finish, by) => keepOpen() || finish(`saved by ${by}`),
    );
  });
  return answer;
}

function sheetIsGone() {
  return waitFor(() => expect(screen.queryByText("Call the clinic")).toBeNull());
}

async function tapOutside() {
  await act(() => new Promise((ready) => setTimeout(ready)));
  await userEvent.click(document.querySelector('[data-state="open"]:not([role])')!);
}

async function pressEscape() {
  fireEvent.keyDown(document.body, { key: "Escape" });
}

async function pressBack() {
  await act(async () => {
    const popped = new Promise((done) => addEventListener("popstate", done, { once: true }));
    history.back();
    await popped;
  });
}

async function tapClose() {
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
}

it.each([
  { way: "a tap outside", leave: tapOutside, expected: "saved by outside" },
  { way: "Escape", leave: pressEscape, expected: "saved by escape" },
  { way: "back", leave: pressBack, expected: "saved by back" },
  { way: "the X", leave: tapClose, expected: null },
])("a sheet with onAway closed by $way answers $expected", async ({ leave, expected }) => {
  const answer = openDraft();
  await leave();
  expect(await answer).toBe(expected);
  await sheetIsGone();
});

it("back reaches a sheet again after the sheet refused to close", async () => {
  let refuses = true;
  const answer = openDraft(() => refuses);
  await pressBack();
  expect(screen.getByText("Call the clinic")).toBeInTheDocument();
  refuses = false;
  await pressBack();
  expect(await answer).toBe("saved by back");
  await sheetIsGone();
});
