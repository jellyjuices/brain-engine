import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";

afterEach(cleanup);

describe("Checkbox", () => {
  it("stays open after a tap until its owner says it is done", async () => {
    const user = userEvent.setup({ delay: null });
    const onChange = vi.fn();
    const { rerender } = render(<Checkbox label="Call mom" onCheckedChange={onChange} />);
    await user.click(screen.getByRole("checkbox", { name: "Call mom" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByRole("checkbox", { name: "Call mom" })).not.toBeChecked();
    rerender(<Checkbox checked label="Call mom" onCheckedChange={onChange} />);
    expect(screen.getByRole("checkbox", { name: "Call mom" })).toBeChecked();
  });
});
