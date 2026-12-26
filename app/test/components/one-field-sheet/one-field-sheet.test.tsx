import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { closeAllLayers } from "@/lib/platform/back-stack.ts";
import { tapWhenReady } from "../../helpers.ts";

const words = copy.goals.addSheet;
const ask = copy.goals.fields;

afterEach(async () => {
  closeAllLayers();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

async function openSheet(start?: string) {
  const user = userEvent.setup({ delay: null });
  const answer = oneFieldSheet(words, start);
  const field = await screen.findByRole("textbox", { name: words.label });
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveStyle({ pointerEvents: "auto" }));
  return { user, answer, field };
}

describe("a sheet with one field that closes with Escape", () => {
  it("asks first, and Keep editing brings the typed words back", async () => {
    const { user, answer, field } = await openSheet();
    await user.type(field, "Learn Spanish{Escape}");
    await tapWhenReady(user, ask.keepEditing);
    const again = await screen.findByRole("textbox", { name: words.label });
    expect(again).toHaveValue("Learn Spanish");
    await user.type(again, " well{Enter}");
    expect(await answer).toBe("Learn Spanish well");
  });

  it("asks again after Keep editing, and Leave drops the words", async () => {
    const { user, answer, field } = await openSheet("Learn Spanish");
    await user.type(field, " well{Escape}");
    await tapWhenReady(user, ask.keepEditing);
    await screen.findByRole("textbox", { name: words.label });
    await user.keyboard("{Escape}");
    await tapWhenReady(user, ask.leave);
    expect(await answer).toBeNull();
  });

  it("closes at once when the words are the words it started with", async () => {
    const { user, answer } = await openSheet("Learn Spanish");
    await user.keyboard("{Escape}");
    expect([await answer, screen.queryByRole("button", { name: ask.leave })]).toEqual([null, null]);
  });
});

it("does not save words that the help line refuses", async () => {
  const user = userEvent.setup({ delay: null });
  const answer = oneFieldSheet({
    title: "Add a word",
    label: "Word",
    button: "Add",
    help: (typed) => ({ text: `Typed ${typed}`, refuses: typed === "salary" }),
  });
  const field = await screen.findByRole("textbox", { name: "Word" });
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveStyle({ pointerEvents: "auto" }));
  await user.type(field, "salary{Enter}");
  expect(screen.getByRole("status")).toHaveTextContent("Typed salary");
  expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
  await user.type(field, "s{Enter}");
  expect(await answer).toBe("salarys");
});

it("a sheet for a secret key hides the key as the owner types it", async () => {
  void oneFieldSheet({ title: "Change the key", label: "Key", button: "Save", secret: true });
  expect(await screen.findByLabelText("Key")).toHaveAttribute("type", "password");
});
