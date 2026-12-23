import { isDay } from "../../shared/todos/index.ts";
import { parseWhen } from "../../src/todos/when-words.ts";

const DAY_NAMES = ["today", "tomorrow", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const NAME_AND_NUMBER = /^([a-z]{3,})\.?(\s+\d{1,2})?$/;

export function oneDayIn(words: string): string | undefined {
  const phrase = words.trim().toLowerCase();
  const [, name, number] = phrase.match(NAME_AND_NUMBER) ?? [];
  const names = number ? MONTH_NAMES : DAY_NAMES;
  if (!name || !names.some((full) => full.startsWith(name))) return undefined;
  try {
    const { due } = parseWhen(phrase);
    return isDay(due) ? due : undefined;
  } catch {
    return undefined;
  }
}
