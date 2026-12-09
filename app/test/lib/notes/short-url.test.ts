// @vitest-environment node
import { describe, expect, it } from "vitest";
import { shortUrl } from "@/lib/notes/short-url.ts";

const cases = [
  [
    "a long path keeps the domain and first path characters",
    "https://www.figma.com/board/5lyH4GW?node-id=1",
    "figma.com/board/…",
  ],
  ["a bare site shows only the domain", "https://example.com/", "example.com"],
  ["a short path stays whole", "https://example.com/a", "example.com/a"],
  ["a bad address stays as typed", "https://", "https://"],
];

describe("shortUrl", () => {
  it.each(cases)("%s", (_name, url, shown) => {
    expect(shortUrl(url!)).toBe(shown);
  });
});
