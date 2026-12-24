import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { fieldsOf, formatTodoLine, newTodoLine, parseTodoLine, SEP, tickTodo, updateTodo, inlineParts } from "../shared/line/index.ts";
import { entryLine } from "../shared/line/note-line.ts";

type Golden = { line: string; parsed: unknown };
const golden: Golden[] = JSON.parse(
  readFileSync(new URL("../shared/line/golden.json", import.meta.url), "utf8"),
);

const FUZZ_TOKENS = [
  "due 2026-11-20",
  "check",
  "energy low",
  "with [Pat Doe](../people/pat-doe.md)",
  "about the weekend",
  "someday",
  "spot by the gate",
  "toward [Print a zine](../goals/print-a-zine.md)",
  "every week",
  "from [2026-11-14 09:30](../journal/2026-11-14.md#0930)",
];

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

test("T1 golden lines parse to their typed object", () => {
  assert.deepEqual(
    golden.map((row) => parseTodoLine(row.line)),
    golden.map((row) => row.parsed),
  );
});

test("T2 every golden line formats back to itself", () => {
  assert.deepEqual(
    golden.map((row) => formatTodoLine(parseTodoLine(row.line)!)),
    golden.map((row) => row.line),
  );
});

test("a bullet that is not a to-do does not parse", () => {
  assert.equal(parseTodoLine("- Just a bullet"), null);
});

test("unknown tokens keep their order and stay out of the text", () => {
  const todo = parseTodoLine("- [ ] Mend the fence · spot by the gate · check · energy low")!;
  assert.deepEqual(fieldsOf(todo), {
    text: "Mend the fence",
    done: false,
    check: true,
    unknown: ["spot by the gate", "energy low"],
  });
});

test("ticking a to-do keeps check and unknown tokens in place", () => {
  const todo = parseTodoLine(
    "- [ ] Call the bike shop · check · energy low · every week · due 2026-11-14",
  )!;
  assert.equal(
    formatTodoLine(tickTodo(todo, "2026-11-14")),
    "- [x] Call the bike shop · check · energy low · due 2026-11-14 · done 2026-11-14",
  );
});

test("a moved to-do keeps its tokens and changes only its When", () => {
  const todo = parseTodoLine("- [ ] Bake rye bread · energy low · due 2026-11-15 · check")!;
  assert.equal(
    formatTodoLine(updateTodo(todo, { due: undefined, outcome: "someday" })),
    "- [ ] Bake rye bread · energy low · check · someday",
  );
});

const FROM = "from [2026-11-14 09:30](../journal/2026-11-14.md#0930)";

test("the · from link-back survives a tick and a move, and a new line puts it last", () => {
  const todo = parseTodoLine(`- [ ] Oil the bike chain · due 2026-11-15 · ${FROM}`)!;
  assert.equal(fieldsOf(todo).from, FROM.slice(5));
  assert.equal(
    formatTodoLine(tickTodo(todo, "2026-11-15")),
    `- [x] Oil the bike chain · due 2026-11-15 · ${FROM} · done 2026-11-15`,
  );
  assert.equal(
    formatTodoLine(updateTodo(todo, { due: undefined, outcome: "someday" })),
    `- [ ] Oil the bike chain · ${FROM} · someday`,
  );
  assert.equal(
    newTodoLine({
      text: "Oil the bike chain",
      due: "2026-11-15",
      check: true,
      from: FROM.slice(5),
    }),
    `- [ ] Oil the bike chain · due 2026-11-15 · check · ${FROM}`,
  );
});

test("T2 fuzz: shuffled tokens round trip in the order written", () => {
  const random = seeded(20261114);
  const lines = Array.from(
    { length: 200 },
    () =>
      `- [ ] Fold the maps${SEP}${shuffled(FUZZ_TOKENS, random)
        .slice(0, 1 + Math.floor(random() * FUZZ_TOKENS.length))
        .join(SEP)}`,
  );
  assert.deepEqual(
    lines.map((line) => formatTodoLine(parseTodoLine(line)!)),
    lines,
  );
});

test("updateTodo sets priority after due and removes it", () => {
  const todo = parseTodoLine("- [ ] Pay the studio rent · due 2026-12-10 · every week")!;
  const updated = updateTodo(todo, { priority: "high" });
  assert.equal(
    formatTodoLine(updated),
    "- [ ] Pay the studio rent · due 2026-12-10 · priority high · every week",
  );
  assert.equal(formatTodoLine(updateTodo(updated, { priority: undefined })), "- [ ] Pay the studio rent · due 2026-12-10 · every week");
});

test("a leading or trailing date is the due date", () => {
  assert.deepEqual(inlineParts("2026-11-23 Book a follow up with Robin @Acme"), { due: "2026-11-23", names: ["Acme"], rest: " Book a follow up with Robin " });
  assert.deepEqual(inlineParts("Book a follow up 2026-11-23"), { due: "2026-11-23", names: [], rest: "Book a follow up " });
});

const NAMES = [
  { name: "two names and a name with a capital inside", text: "Call @Robin and @NorthWind about it", names: ["Robin", "NorthWind"] },
  { name: "a repeated name shows once", text: "@Robin then @Robin", names: ["Robin"] },
  { name: "a name punctuated at the end still counts", text: "Ask @Robin, then @Omar.", names: ["Robin", "Omar"] },
];

for (const c of NAMES) {
  test(c.name, () => {
    assert.deepEqual(inlineParts(c.text).names, c.names);
  });
}

test("an email is not a name", () => {
  assert.deepEqual(inlineParts("Write to robin@example.com"), { names: [], rest: "Write to robin@example.com" });
});

test("the rest is the text without the due date and the names", () => {
  assert.equal(inlineParts("Call @Robin and @NorthWind 2026-11-23").rest, "Call  and  ");
  assert.equal(inlineParts("2026-11-23 Call 2026-11-23").rest, " Call 2026-11-23");
  assert.equal(inlineParts("2026-13-45 Call 2026-11-23").rest, "2026-13-45 Call ");
  assert.equal(inlineParts("Pay on 2026-11-23 the rent").rest, "Pay on 2026-11-23 the rent");
});

test("entry line: a whole text keeps its lines under one dated bullet", () => {
  assert.equal(entryLine("2026-11-14", "  Gift ideas:\r\n- a mug  \n\n- tea\n", true), "- 2026-11-14 · Gift ideas:\n  - a mug\n\n  - tea");
});

test("entry line: a text that is not whole goes on one line", () => {
  assert.equal(entryLine("2026-11-14", " Likes tea, \n  not coffee. ", false), "- 2026-11-14 · Likes tea, not coffee.");
});
