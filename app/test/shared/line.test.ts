import { describe, expect, it } from "vitest";
import golden from "@shared/line/golden.json";
import { formatTodoLine, parseTodoLine } from "@shared/line/index.ts";

describe("shared to-do line", () => {
  it.each(golden)("T1 parses $line", ({ line, parsed }) => {
    expect(parseTodoLine(line)).toEqual(parsed);
  });

  it.each(golden)("T2 formats $line back to itself", ({ line }) => {
    expect(formatTodoLine(parseTodoLine(line)!)).toBe(line);
  });
});
