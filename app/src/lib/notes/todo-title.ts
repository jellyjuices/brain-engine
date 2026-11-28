import { inlineParts } from "@shared/line/index.ts";
import { plainText } from "./search.ts";

function escaped(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function todoTitle(text: string) {
  const { due, names } = inlineParts(text);
  let shown = text;
  if (due) {
    const date = escaped(due);
    const leading = new RegExp(`^\\s*${date}(?![\\d-])`);
    shown = leading.test(shown)
      ? shown.replace(leading, "")
      : shown.replace(new RegExp(`(?<![\\d-])${date}\\s*$`), "");
  }
  for (const name of names) {
    shown = shown.replace(new RegExp(`(?<![\\p{L}\\p{N}_.])@${escaped(name)}`, "gu"), "");
  }
  return plainText(shown).trim();
}
