import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";

const REST = { bold: false, italic: false, list: false, tag: false, date: false, mention: false };

function none() {}

afterEach(cleanup);

it.each([
  { state: "on", disabled: false, saves: 1 },
  { state: "off", disabled: true, saves: 0 },
])("a tap on the checkmark that is $state saves $saves times", async ({ disabled, saves }) => {
  const onSave = vi.fn();
  render(
    <AddToolbar
      variant="secondary"
      actions={{ bold: none, italic: none, list: none, tag: none, date: none, link: none }}
      pressed={REST}
      drawer={null}
      save={{ onSave, disabled }}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(onSave).toHaveBeenCalledTimes(saves);
});
