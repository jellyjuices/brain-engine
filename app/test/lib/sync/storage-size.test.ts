import { expect, it } from "vitest";
import { sizeText } from "@/lib/sync/storage-size.ts";

it.each([
  [0, "0 MB"],
  [400, "Less than 1 MB"],
  [38_200_000, "38 MB"],
  [1_240_000_000, "1.2 GB"],
])("%i bytes show as %s", (bytes, text) => {
  expect(sizeText(bytes)).toBe(text);
});
