// @vitest-environment node
import { describe, expect, it } from "vitest";
import { inline, type InlineToken } from "@/lib/notes/inline-tokens";

function text(tokens: InlineToken[]): string {
  return tokens
    .map((t) => {
      if (t.t === "text") return t.text;
      if (t.t === "code") return t.text;
      return text(t.children);
    })
    .join("");
}

function linkHref(tokens: InlineToken[]): string | undefined {
  const link = tokens.find((t) => t.t === "link");
  return link?.href;
}

function linkExternal(tokens: InlineToken[]): boolean | undefined {
  const link = tokens.find((t) => t.t === "link");
  return link?.external;
}

describe("inline", () => {
  it("parses bold, italic and code", () => {
    const tokens = inline("**bold** and *italic* and `code`", "a.md");
    expect(tokens.map((t) => t.t)).toEqual(["strong", "text", "em", "text", "code"]);
  });

  it("parses a markdown link with a https URL", () => {
    const tokens = inline("[Title](https://figma.com/x)", "a.md");
    expect(linkHref(tokens)).toBe("https://figma.com/x");
    expect(linkExternal(tokens)).toBe(true);
    expect(text(tokens)).toBe("Title");
  });

  it.each([
    ["trailing dot", "visit https://figma.com.", "visit ", "https://figma.com", "."],
    ["trailing comma", "see https://figma.com,", "see ", "https://figma.com", ","],
    ["trailing paren", "(https://figma.com)", "(", "https://figma.com", ")"],
    ["bare http link", "go to http://example.com now", "go to ", "http://example.com", " now"],
    [
      "bare https link with path",
      "see https://figma.com/file/123 end",
      "see ",
      "https://figma.com/file/123",
      " end",
    ],
  ])("handles %s", (_name, src, before: string, url: string, after: string) => {
    const tokens = inline(src, "a.md");
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual([before, after]);
    expect(tokens.filter((t) => t.t === "link")).toHaveLength(1);
    expect(linkHref(tokens)).toBe(url);
    expect(linkExternal(tokens)).toBe(true);
  });

  it("keeps a link inside code as code", () => {
    const tokens = inline("`https://figma.com/x`", "a.md");
    expect(tokens.map((t) => t.t)).toEqual(["code"]);
    expect((tokens[0] as { t: "code"; text: string }).text).toBe("https://figma.com/x");
  });

  it.each([
    ["never treats javascript: as a link", "javascript:alert(1)"],
    ["leaves plain text as text tokens", "just some words"],
  ])("%s", (_name, src: string) => {
    const tokens = inline(src, "a.md");
    expect(tokens.map((t) => t.t)).toEqual(["text"]);
    expect(text(tokens)).toBe(src);
  });

  it.each([
    ["at a space", "https://a.com foo", " foo"],
    ["before a comma", "https://a.com,done", ",done"],
    ["before a semicolon", "https://a.com;end", ";end"],
  ])("stops %s in a bare url", (_name, src: string, rest: string) => {
    const tokens = inline(src, "a.md");
    expect(linkHref(tokens)).toBe("https://a.com");
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual([rest]);
  });

  it("stops before a backtick in a bare url", () => {
    const tokens = inline("https://a.com`code`", "a.md");
    expect(linkHref(tokens)).toBe("https://a.com");
    expect(tokens.map((t) => t.t)).toEqual(["link", "code"]);
  });

  it("handles multiple bare urls", () => {
    const tokens = inline("https://a.com and https://b.com", "a.md");
    const links = tokens.filter((t) => t.t === "link");
    expect(links).toHaveLength(2);
    expect(linkHref(tokens)).toBe("https://a.com");
  });

  it("renders a markdown link text not the url", () => {
    const tokens = inline("[Click here](https://figma.com/x)", "a.md");
    expect(linkHref(tokens)).toBe("https://figma.com/x");
    expect(text(tokens)).toBe("Click here");
  });
});
