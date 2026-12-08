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
  ])("handles %s", (_name, src, before: string, url: string, after: string) => {
    const tokens = inline(src, "a.md");
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual([before, after]);
    expect(linkHref(tokens)).toBe(url);
    expect(linkExternal(tokens)).toBe(true);
  });

  it("keeps a link inside code as code", () => {
    const tokens = inline("`https://figma.com/x`", "a.md");
    expect(tokens.map((t) => t.t)).toEqual(["code"]);
    expect((tokens[0] as { t: "code"; text: string }).text).toBe("https://figma.com/x");
  });

  it("never treats javascript: as a link", () => {
    const tokens = inline("javascript:alert(1)", "a.md");
    expect(tokens.map((t) => t.t)).toEqual(["text"]);
    expect(text(tokens)).toBe("javascript:alert(1)");
  });

  it("leaves plain text as text tokens", () => {
    const tokens = inline("just some words", "a.md");
    expect(tokens.map((t) => t.t)).toEqual(["text"]);
    expect(text(tokens)).toBe("just some words");
  });

  it("handles bare http link", () => {
    const tokens = inline("go to http://example.com now", "a.md");
    const links = tokens.filter((t) => t.t === "link");
    expect(links).toHaveLength(1);
    expect(linkHref(tokens)).toBe("http://example.com");
    expect(linkExternal(tokens)).toBe(true);
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual(["go to ", " now"]);
  });

  it("handles bare https link with path", () => {
    const tokens = inline("see https://figma.com/file/123 end", "a.md");
    const links = tokens.filter((t) => t.t === "link");
    expect(links).toHaveLength(1);
    expect(linkHref(tokens)).toBe("https://figma.com/file/123");
    expect(linkExternal(tokens)).toBe(true);
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual(["see ", " end"]);
  });

  it("stops at a space in a bare url", () => {
    const tokens = inline("https://a.com foo", "a.md");
    expect(linkHref(tokens)).toBe("https://a.com");
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual([" foo"]);
  });

  it("stops before a comma in a bare url", () => {
    const tokens = inline("https://a.com,done", "a.md");
    expect(linkHref(tokens)).toBe("https://a.com");
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual([",done"]);
  });

  it("stops before a backtick in a bare url", () => {
    const tokens = inline("https://a.com`code`", "a.md");
    expect(linkHref(tokens)).toBe("https://a.com");
    expect(tokens.map((t) => t.t)).toEqual(["link", "code"]);
  });

  it("stops before a semicolon in a bare url", () => {
    const tokens = inline("https://a.com;end", "a.md");
    expect(linkHref(tokens)).toBe("https://a.com");
    const textParts = tokens.filter((t) => t.t === "text");
    expect(textParts.map((t) => t.text)).toEqual([";end"]);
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
