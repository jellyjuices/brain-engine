import { inlineParts } from "@shared/line/index.ts";
import { plainText } from "./search.ts";

export function todoTitle(text: string) {
  return plainText(inlineParts(text).rest).trim();
}
