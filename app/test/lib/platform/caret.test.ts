import { afterEach, expect, it, vi } from "vitest";
import { keepCaretInView } from "@/lib/platform/caret.ts";

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it("a caret on an empty line under the box scrolls to that line, not to the end", () => {
  const area = document.createElement("div");
  const first = document.createElement("div");
  const empty = document.createElement("div");
  const last = document.createElement("div");
  first.textContent = "Cedar lasts longer than pine.";
  empty.append(document.createElement("br"));
  last.textContent = "Order the posts.";
  area.append(first, empty, last);
  document.body.append(area);
  Object.defineProperty(area, "scrollHeight", { value: 500 });
  vi.spyOn(Range.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 0, 0));
  vi.spyOn(area, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 100));
  vi.spyOn(empty, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 120, 300, 24));
  const range = document.createRange();
  range.setStart(empty, 0);
  range.collapse(true);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  area.scrollTop = 10;

  keepCaretInView(area);

  expect(area.scrollTop).toBe(78);
});
