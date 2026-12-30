import { MapPinIcon } from "@/components/icons/phosphor/index.ts";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { PickField } from "@/components/field/pick-field.tsx";
import { copy } from "@/content/index.ts";

afterEach(cleanup);

function show(value?: string) {
  const onPick = vi.fn();
  const onClear = vi.fn();
  render(
    <PickField
      label="Place"
      placeholder="Pick a place"
      icon={MapPinIcon}
      value={value}
      onPick={onPick}
      onClear={onClear}
    />,
  );
  return { onPick, onClear, user: userEvent.setup() };
}

it("an empty field shows the placeholder, opens the pick and has no clear button", async () => {
  const { onPick, user } = show();

  await user.click(screen.getByRole("button", { name: "Pick a place" }));

  expect(onPick).toHaveBeenCalledOnce();
  expect(screen.queryByRole("button", { name: copy.common.clear })).toBeNull();
});

it("a filled field shows the value and clears it", async () => {
  const { onClear, user } = show("Sample place");

  await user.click(screen.getByRole("button", { name: copy.common.clear }));

  expect(screen.getByRole("button", { name: "Sample place" })).toBeVisible();
  expect(onClear).toHaveBeenCalledOnce();
});
