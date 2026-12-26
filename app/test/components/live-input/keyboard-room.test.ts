import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

function valueOf(file: string, selector: string, property: string) {
  const css = readFileSync(join(import.meta.dirname, "../../../src", file), "utf8");
  const lines = css.split("\n");
  const start = lines.indexOf(`${selector} {`);
  const rule = lines.slice(start, lines.indexOf("}", start)).map((line) => line.trim());
  const found = rule.find((line) => line.startsWith(`${property}:`));
  return found?.slice(property.length + 1, -1).trim();
}

const NOTE = "screens/note/note.module.css";
const SHEET = "components/sheet/sheet.module.css";

it.each([
  {
    name: "the text box keeps two lines under a tall card",
    file: "components/add-input/add-input.module.css",
    selector: ".pageInput",
    property: "min-height",
    value: "calc(var(--size-control) * 2)",
  },
  {
    name: "the note text grows with its words and does not shrink",
    file: NOTE,
    selector: ".editBody",
    property: "flex",
    value: "1 0 auto",
  },
  {
    name: "the note tool bar stays at the bottom of the screen",
    file: NOTE,
    selector: ".editTools",
    property: "position",
    value: "sticky",
  },
  {
    name: "a sheet has no home bar space while the keyboard is open",
    file: SHEET,
    selector: "[data-keyboard] .sheet",
    property: "padding-bottom",
    value: "var(--space-lg)",
  },
  {
    name: "a sheet has the home bar space with no keyboard",
    file: SHEET,
    selector: ".sheet",
    property: "padding-bottom",
    value: "calc(var(--space-lg) + env(safe-area-inset-bottom))",
  },
  {
    name: "a sheet has no space under its tool bar",
    file: SHEET,
    selector: '.sheet:has([role="toolbar"]):not(:has([hidden] [role="toolbar"]))',
    property: "padding-bottom",
    value: "0",
  },
  {
    name: "the @ list is as high as the space above the keyboard allows",
    file: "components/mention-suggestions/mention-suggestions.module.css",
    selector: ".mentionSuggestions",
    property: "max-height",
    value: "var(--drawer-max, calc(var(--vvh, 100dvh) * 0.4))",
  },
])("$name", ({ file, selector, property, value }) => {
  expect(valueOf(file, selector, property)).toBe(value);
});
