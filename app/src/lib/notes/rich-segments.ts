import {
  BULLET,
  HEADING,
  TODO_LINE,
  picker,
  type Blocks,
  type Mark,
  type Picked,
  type Segment,
} from "./live-marks.ts";
import { BOLD, ITALIC, type Rich } from "./rich-text.ts";

const PREFIX: Mark[] = ["bullet", "todo", "done", "mark"];
const NO_PREFIX = { length: 0, mark: "mark" as Mark, head: 0 };

function prefixOf(line: string, blocks: Blocks) {
  if (blocks === "note") {
    const todo = TODO_LINE.exec(line);
    if (todo)
      return {
        length: todo[2]!.length,
        mark: (todo[3] === " " ? "todo" : "done") as Mark,
        head: todo[1]!.length,
      };
    const heading = HEADING.exec(line);
    if (heading) return { length: heading[1]!.length, mark: "mark" as Mark, head: 0 };
  }
  const bullet = BULLET.exec(line);
  if (!bullet) return NO_PREFIX;
  return { length: bullet[2]!.length, mark: "bullet" as Mark, head: bullet[1]!.length };
}

function markNames(text: string, picked: Picked, marks: Mark[][]) {
  const chips = picker(picked);
  if (!chips) return;
  const all = new RegExp(chips.source, "gu");
  for (const hit of text.matchAll(all))
    for (let i = hit.index; i < hit.index + hit[0].length; i++) marks[i]!.push("mention");
}

function markBlocks(text: string, blocks: Blocks, marks: Mark[][]) {
  let at = 0;
  for (const line of text.split("\n")) {
    const prefix = prefixOf(line, blocks);
    const from = at + prefix.head;
    const body = from + prefix.length;
    for (let i = from; i < body; i++) marks[i] = [prefix.mark];
    if (prefix.mark === "mark" && prefix.length)
      for (let i = body; i < at + line.length; i++) marks[i]!.push("heading");
    at += line.length + 1;
  }
}

function extraMarks(text: string, picked: Picked, blocks: Blocks): Mark[][] {
  const marks: Mark[][] = Array.from({ length: text.length }, () => []);
  markNames(text, picked, marks);
  if (blocks !== "none") markBlocks(text, blocks, marks);
  return marks;
}

export function richSegments(rich: Rich, picked: Picked, blocks: Blocks = "lists"): Segment[] {
  const extra = extraMarks(rich.text, picked, blocks);
  const out: Segment[] = [];
  for (let i = 0; i < rich.text.length; i++) {
    const ch = rich.text[i]!;
    const style = ch === "\n" ? 0 : (rich.styles[i] ?? 0);
    const own = extra[i]!;
    const prefix = own.length === 1 && PREFIX.includes(own[0]!);
    const marks: Mark[] = prefix
      ? own
      : [
          ...(style & BOLD ? (["bold"] as const) : []),
          ...(style & ITALIC ? (["italic"] as const) : []),
          ...own,
        ];
    const last = out[out.length - 1];
    if (last && last.marks.join() === marks.join()) last.text += ch;
    else out.push({ text: ch, marks });
  }
  return out;
}
