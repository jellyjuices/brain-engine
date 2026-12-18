import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AskAnswer } from "@/components/ask-answer/ask-answer.tsx";
import type { AnswerView } from "@/components/ask-answer/use-answer.ts";
import type { AskLine } from "@/lib/notes/server-search.ts";

afterEach(cleanup);

const source: AskLine = {
  path: "people/sam-okafor.md",
  line: 12,
  date: "2026-11-28",
  text: "Sam's party is on Saturday December 12.",
  title: "Sam Okafor",
};

const idleView: AnswerView = { state: "idle" };
const workingView: AnswerView = { state: "working" };
const noneView: AnswerView = { state: "none" };
const failedView: AnswerView = { state: "failed" };
const answerView: AnswerView = {
  state: "answer",
  answer: "Sam's party is on Saturday December 12.",
  sources: [source],
};
const answerEmptyView: AnswerView = {
  state: "answer",
  answer: "Sam's party is on Saturday December 12.",
  sources: [],
};

describe("AskAnswer", () => {
  it("shows nothing when idle", () => {
    render(<AskAnswer view={idleView} onRetry={() => {}} />);
    expect(screen.queryByText("Finding the answer in your notes")).toBeNull();
    expect(screen.queryByText("Your notes do not say. Try other words, or add a note.")).toBeNull();
    expect(screen.queryByText("No answer this time")).toBeNull();
    expect(screen.queryByText("Sam's party is on Saturday December 12.")).toBeNull();
  });

  it("shows a busy row when working", () => {
    render(<AskAnswer view={workingView} onRetry={() => {}} />);
    expect(screen.getByText("Finding the answer in your notes")).toBeInTheDocument();
  });

  it("shows no answer text when none", () => {
    render(<AskAnswer view={noneView} onRetry={() => {}} />);
    expect(
      screen.getByText("Your notes do not say. Try other words, or add a note."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Sam's party is on Saturday December 12.")).toBeNull();
  });

  it("shows failed state with try again button", () => {
    render(<AskAnswer view={failedView} onRetry={() => {}} />);
    expect(screen.getByText("No answer this time")).toBeInTheDocument();
    expect(screen.getByText("The helper on your home server did not answer.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("calls onRetry once when try again is tapped", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<AskAnswer view={failedView} onRetry={onRetry} />);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the generated card with one source", () => {
    render(<AskAnswer view={answerView} onRetry={() => {}} />);
    expect(screen.getByText("Generated")).toBeInTheDocument();
    expect(screen.getByText("Sam's party is on Saturday December 12.")).toBeInTheDocument();
    expect(screen.getByText("From your notes")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    const link = screen.getByRole("link");
    expect(link).toHaveTextContent("Sam Okafor");
    expect(link).toHaveAttribute("href", expect.stringContaining("people/sam-okafor"));
  });

  it("shows the generated card with no sources", () => {
    render(<AskAnswer view={answerEmptyView} onRetry={() => {}} />);
    expect(screen.getByText("Generated")).toBeInTheDocument();
    expect(screen.getByText("Sam's party is on Saturday December 12.")).toBeInTheDocument();
    expect(screen.queryByText("From your notes")).toBeNull();
  });
});
