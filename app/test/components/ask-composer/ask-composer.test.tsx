import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AskComposer } from "@/components/ask-composer/ask-composer.tsx";

afterEach(cleanup);

describe("AskComposer", () => {
  it("shows a disabled send button when the value is empty", async () => {
    render(<AskComposer value="" busy={false} onChange={() => {}} onSend={() => {}} />);
    const button = screen.getByRole("button", { name: "Ask" });
    expect(button).toBeDisabled();
  });

  it("shows a disabled send button when the value is spaces only", async () => {
    render(<AskComposer value="   " busy={false} onChange={() => {}} onSend={() => {}} />);
    const button = screen.getByRole("button", { name: "Ask" });
    expect(button).toBeDisabled();
  });

  it("shows a disabled send button when busy is true", async () => {
    render(<AskComposer value="hello" busy={true} onChange={() => {}} onSend={() => {}} />);
    const button = screen.getByRole("button", { name: "Ask" });
    expect(button).toBeDisabled();
  });

  it("shows an enabled send button when there is text and busy is false", async () => {
    render(<AskComposer value="hello" busy={false} onChange={() => {}} onSend={() => {}} />);
    const button = screen.getByRole("button", { name: "Ask" });
    expect(button).toBeEnabled();
  });

  it("calls onChange when text is typed", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<AskComposer value="" busy={false} onChange={onChange} onSend={() => {}} />);
    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "hello");
    expect(onChange).toHaveBeenLastCalledWith("o");
  });

  it("calls onSend once when Enter is pressed with text", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<AskComposer value="hello" busy={false} onChange={() => {}} onSend={onSend} />);
    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "{Enter}");
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("does not call onSend when Enter is pressed with empty value", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<AskComposer value="" busy={false} onChange={() => {}} onSend={onSend} />);
    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "{Enter}");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("does not call onSend when Enter is pressed while busy", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<AskComposer value="hello" busy={true} onChange={() => {}} onSend={onSend} />);
    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "{Enter}");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("does not call onSend when Shift+Enter is pressed", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<AskComposer value="hello" busy={false} onChange={() => {}} onSend={onSend} />);
    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "{Shift>}{Enter}{/Shift>}");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("calls onSend once when the Ask button is tapped", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<AskComposer value="hello" busy={false} onChange={() => {}} onSend={onSend} />);
    const button = screen.getByRole("button", { name: "Ask" });
    await user.click(button);
    expect(onSend).toHaveBeenCalledTimes(1);
  });
});
