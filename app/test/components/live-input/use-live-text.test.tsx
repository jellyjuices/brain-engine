import { useRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { LIVE_CLASSES } from "@/components/add-input/live-classes.ts";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { typeInto } from "../../live-box.ts";

function Box({
  initial = "",
  inlineTags,
  onEnter,
}: {
  initial?: string;
  inlineTags?: boolean;
  onEnter?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const words = useLiveText({
    box,
    from: "journal/walk.md",
    blocks: "note",
    initial,
    tags: [],
    inlineTags,
    setTags: () => {},
    pick: () => "",
    notes: [],
  });
  return (
    <AddInput
      ref={box}
      variant="secondary"
      words={{ label: "Edit note", hint: "" }}
      onEnter={onEnter}
      {...words.events}
    />
  );
}

function namesShown() {
  const found = screen.getByRole("textbox").querySelectorAll(`.${LIVE_CLASSES.mention}`);
  return [...found].map((span) => span.textContent);
}

afterEach(cleanup);

it.each([
  { inlineTags: true, shown: ["#walks", "#health"] },
  { inlineTags: false, shown: [] },
])("tags in the saved text are marked when inlineTags is $inlineTags", ({ inlineTags, shown }) => {
  render(<Box initial="Calm today. #walks #health" inlineTags={inlineTags} />);
  expect(namesShown()).toEqual(shown);
});

it("Enter in a one-line box moves on and adds no line", () => {
  const onEnter = vi.fn();
  render(<Box onEnter={onEnter} />);
  const box = screen.getByRole("textbox");
  typeInto(box, "Call the clinic");
  const typed = fireEvent.keyDown(box, { key: "Enter" });
  expect({ moved: onEnter.mock.calls.length, typed }).toEqual({ moved: 1, typed: false });
});
