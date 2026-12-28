// @vitest-environment node
import { describe, expect, it } from "vitest";
import { insertTrigger, prefixLines, pullTags } from "@/lib/notes/markers.ts";

describe("prefixLines", () => {
  it.each([
    ["adds a list mark to each selected line", "one\ntwo\nthree", 1, 6, "- one\n- two\nthree"],
    ["removes the mark when every line has it", "- one\n- two", 0, 11, "one\ntwo"],
  ])("%s", (_, value, start, end, result) => {
    expect(prefixLines(value, start, end, "- ").value).toBe(result);
  });

  it("moves the caret with the line", () => {
    expect(prefixLines("a\nbc", 3, 3, "- ")).toEqual({ value: "a\n- bc", start: 5, end: 5 });
  });

  it.each([
    ["a text that starts with a blank line", "\none", 0, 4, "\n- one"],
    ["a whole-line selection that ends after the line break", "one\ntwo", 0, 4, "- one\ntwo"],
    ["blank lines inside the selection", "one\n\ntwo", 0, 8, "- one\n\n- two"],
    ["a caret inside an existing mark", "- one", 1, 1, "one"],
  ])("handles %s", (_, value, start, end, result) => {
    expect(prefixLines(value, start, end, "- ").value).toBe(result);
  });
});

describe("insertTrigger", () => {
  it("adds a space before the trigger after a word", () => {
    expect(insertTrigger("call", 4, 4, "@")).toEqual({ value: "call @", start: 6, end: 6 });
  });

  it("keeps the selection as the query", () => {
    expect(insertTrigger("pay work", 4, 8, "#")).toEqual({ value: "pay #work", start: 9, end: 9 });
  });
});

describe("pullTags", () => {
  it("takes picked tags out of the text", () => {
    expect(pullTags("Pay rent #money soon", ["money", "home"])).toEqual({
      text: "Pay rent soon",
      tags: ["money"],
    });
  });

  it("leaves a tag word that is part of another word", () => {
    expect(pullTags("a#money b", ["money"])).toEqual({ text: "a#money b", tags: [] });
  });

  it("keeps the owner's own double spaces and line breaks", () => {
    expect(pullTags("Pay  rent #money\nsoon", ["money"])).toEqual({
      text: "Pay  rent\nsoon",
      tags: ["money"],
    });
  });

  it.each([
    ["takes a tag typed in capitals", "Cook #Beans then", "Cook then", ["beans"]],
    ["leaves a tag inside code", "Say `#beans` once", "Say `#beans` once", []],
    ["leaves a tag inside a link", "See [x](#beans)", "See [x](#beans)", []],
  ])("%s", (_, text, rest, tags) => {
    expect(pullTags(text, ["beans"])).toEqual({ text: rest, tags });
  });
});
