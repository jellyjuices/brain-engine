import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AskComposer } from "@/components/ask-composer/ask-composer.tsx";

afterEach(cleanup);

function draw(value: string, busy = false) {
  const onSend = vi.fn();
  render(<AskComposer value={value} busy={busy} onChange={() => {}} onSend={onSend} />);
  return { onSend, user: userEvent.setup({ delay: null }) };
}

const HELD = [
  { name: "no text", value: "", busy: false },
  { name: "only spaces", value: "   ", busy: false },
  { name: "a question that is still busy", value: "hello", busy: true },
];

describe("AskComposer", () => {
  it.each(HELD)("sends nothing with $name", async ({ value, busy }) => {
    const { onSend, user } = draw(value, busy);
    expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();
    await user.type(screen.getByRole("textbox"), "{Enter}");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("sends once on Enter and once on a tap, not on Shift+Enter", async () => {
    const { onSend, user } = draw("hello");
    await user.type(screen.getByRole("textbox"), "{Shift>}{Enter}{/Shift}");
    expect(onSend).not.toHaveBeenCalled();
    await user.type(screen.getByRole("textbox"), "{Enter}");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(onSend).toHaveBeenCalledTimes(2);
  });
});
