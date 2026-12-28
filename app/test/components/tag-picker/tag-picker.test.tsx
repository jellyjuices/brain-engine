import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TagPicker } from "@/components/tag-picker/tag-picker.tsx";

afterEach(cleanup);

const tags = ["Ask", "Buy", "Call", "Errand", "Fix"];

function show(picked: string[], onSave = vi.fn()) {
  render(<TagPicker title="Manage tags" tags={tags} picked={picked} onSave={onSave} />);
  return { user: userEvent.setup({ delay: null }), onSave };
}

function rowNames() {
  return screen
    .getAllByRole("button", { pressed: undefined })
    .filter((b) => b.hasAttribute("aria-pressed"))
    .map((b) => b.textContent);
}

describe("the tag picker", () => {
  it("puts picked tags first when the search is empty", () => {
    show(["Fix", "Buy"]);
    expect(rowNames()).toEqual(["Buy", "Fix", "Ask", "Call", "Errand"]);
  });

  it("keeps search order while typing, with picked tags still ticked", async () => {
    const { user } = show(["Fix", "Errand"]);
    await user.type(screen.getByRole("searchbox"), "r");
    expect(rowNames()).toEqual(["Errand"]);
    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "a");
    expect(rowNames()).toEqual(["Ask", "Call", "Errand"]);
    expect(screen.getByRole("button", { name: /Errand/ }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: /Ask/ }).getAttribute("aria-pressed")).toBe("false");
  });

  it("uses its own search words", () => {
    show([]);
    expect(screen.getByPlaceholderText("Find or add a tag")).toBeTruthy();
  });

  it("offers Add <words> as a tag last, only without an exact match", async () => {
    const { user } = show([]);
    await user.type(screen.getByRole("searchbox"), "ask");
    expect(screen.queryByText("Add ask as a tag")).toBeNull();
    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "garden");
    expect(screen.getByText("Add garden as a tag")).toBeTruthy();
  });

  it("adds the new tag, ticks it and saves it", async () => {
    const { user, onSave } = show(["Ask"]);
    await user.type(screen.getByRole("searchbox"), "garden");
    await user.click(screen.getByText("Add garden as a tag"));
    expect(screen.getByRole("button", { name: /garden/ }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith(["Ask", "garden"]);
  });

  it("makes a typed #Beans the tag beans", async () => {
    const { user, onSave } = show([]);
    await user.type(screen.getByRole("searchbox"), "#Beans");
    await user.click(screen.getByText("Add beans as a tag"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith(["beans"]);
  });

  it("saves with no tags when every tag is unticked", async () => {
    const { user, onSave } = show(["Fix"]);
    await user.click(screen.getByRole("button", { name: /Fix/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith([]);
  });
});
