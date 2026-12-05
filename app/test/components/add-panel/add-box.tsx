import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { typeInto } from "../../live-box.ts";

export async function openAddBox(kind: "To-do" | "Journal" | "Note", text: string) {
  const user = userEvent.setup({ delay: null });
  render(<AddPanel />);
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: kind }));
  const box = await screen.findByRole("textbox", { name: kind });
  typeInto(box, text);
  return { user, box };
}
