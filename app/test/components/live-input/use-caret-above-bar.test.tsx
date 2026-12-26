import { useRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useCaretAboveBar } from "@/components/live-input/use-caret-above-bar.ts";
import { selectEditable } from "@/lib/platform/editable.ts";

const BAR_TOP = 400;

function Page() {
  const bar = useRef<HTMLDivElement>(null);
  useCaretAboveBar(bar);
  return (
    <main style={{ overflowY: "auto" }}>
      <div role="textbox" tabIndex={0} contentEditable suppressContentEditableWarning>
        Cedar lasts longer than pine.
      </div>
      <div ref={bar} role="toolbar" />
    </main>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it.each([
  { place: "under the bar", bottom: 430, moves: [[{ top: 42 }]] },
  { place: "clear of the bar", bottom: 300, moves: [] },
])("a caret $place scrolls the page by what the bar covers", ({ bottom, moves }) => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(60);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, BAR_TOP, 390, 60),
  );
  vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([
    new DOMRect(0, bottom - 24, 1, 24),
  ] as unknown as DOMRectList);
  render(<Page />);
  const scrollBy = vi.spyOn(screen.getByRole("main"), "scrollBy").mockReturnValue(undefined);
  const box = screen.getByRole("textbox");
  box.focus();
  scrollBy.mockClear();
  selectEditable(box, 5, 5);
  document.dispatchEvent(new Event("selectionchange"));
  expect(scrollBy.mock.calls.slice(-1)).toEqual(moves);
});
