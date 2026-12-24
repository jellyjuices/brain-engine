import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWhen, splitPrefix, whenFrom } from "../shared/todos/index.ts";

const NOW = "2026-11-05";

test("a date that is not on the calendar is not a day", () => {
  assert.throws(() => parseWhen("2026-02-31", NOW), /There is no 2026-02-31\./);
  assert.equal(whenFrom("2026-13-01", NOW), undefined);
  assert.deepEqual(splitPrefix("2026-02-31: nope", NOW), { text: "2026-02-31: nope" });
});

test("a word that only starts like a weekday is not a day", () => {
  const lines = ["Wedding: book the hall", "Money: pay the rent", "Friend: call back", "Satisfaction: send the form"];
  assert.deepEqual(lines.map((line) => splitPrefix(line, NOW)), lines.map((text) => ({ text })));
});

test("a weekday reads the same in full and in short", () => {
  const words = ["sat", "saturday", "tue", "tues", "tuesday", "wed", "weds", "wednesday", "thu", "thurs", "thursday"];
  assert.deepEqual(words.map((word) => parseWhen(word, NOW).due), [
    "2026-11-07", "2026-11-07",
    "2026-11-10", "2026-11-10", "2026-11-10",
    "2026-11-11", "2026-11-11", "2026-11-11",
    "2026-11-12", "2026-11-12", "2026-11-12",
  ]);
});

test("when words and date prefixes give a date or a token, and other words keep their colon", () => {
  const prefixes = ["tomorrow: x", "today: x", "fri: x", "2026-12-01: x", "2026-12-01:x", "someday: x", "note: x"];
  assert.deepEqual(prefixes.map((line) => [splitPrefix(line, NOW).when?.kind, splitPrefix(line, NOW).when?.due, splitPrefix(line, NOW).text]), [
    ["date", "2026-11-06", "x"],
    ["today", "2026-11-05", "x"],
    ["date", "2026-11-06", "x"],
    ["date", "2026-12-01", "x"],
    ["date", "2026-12-01", "x"],
    ["someday", undefined, "x"],
    ["note", undefined, "x"],
  ]);
  const plain = ["Re: the thing", "Roofer:call them", "https://example.com"];
  assert.deepEqual(plain.map((line) => splitPrefix(line, NOW)), plain.map((text) => ({ text })));
  assert.deepEqual(parseWhen("today", NOW), { due: NOW, label: "today" });
  assert.equal(parseWhen("thu", NOW).due, "2026-11-12");
  assert.deepEqual(parseWhen("someday", NOW), { outcome: "someday", label: "someday" });
  assert.throws(() => parseWhen("soon", NOW));
});
